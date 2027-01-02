import Foundation

// The decisions of the shell that need no UIKit, compiled with their sources
// outside Xcode by `npm --prefix mobile run test:ios`.

var failures = 0

func expect(_ actual: UniversalLink.Destination, _ expected: UniversalLink.Destination, _ name: String) {
    if actual == expected {
        print("ok - \(name)")
    } else {
        failures += 1
        print("not ok - \(name): got \(actual), expected \(expected)")
    }
}

func link(_ raw: String) -> URL { URL(string: raw)! }

let cloud = "https://www.minddy.app"
let selfHosted = "https://minddy.example.com"

expect(
    UniversalLink.destination(of: link("https://www.minddy.app/projects/min-3f2a9c81?issue=MIN-42"), server: cloud),
    .app(path: "/projects/min-3f2a9c81?issue=MIN-42"),
    "a link of the selected server opens in the app with its query"
)
expect(
    UniversalLink.destination(of: link("https://WWW.minddy.app/inbox#latest"), server: cloud),
    .app(path: "/inbox#latest"),
    "the host compares without case and the fragment is kept"
)
expect(
    UniversalLink.destination(of: link("https://www.minddy.app/auth/callback?token_hash=a%2Bb&type=signup&next=/auth/confirmed"), server: cloud),
    .app(path: "/auth/callback?token_hash=a%2Bb&type=signup&next=/auth/confirmed"),
    "an e-mail link keeps its encoded token"
)
expect(
    UniversalLink.destination(of: link("https://www.minddy.app"), server: cloud),
    .app(path: "/"),
    "a bare origin opens the server's root"
)
expect(
    UniversalLink.destination(of: link("https://www.minddy.app/projects/min-3f2a9c81"), server: selfHosted),
    .browser(link("https://www.minddy.app/projects/min-3f2a9c81")),
    "a minddy Cloud link opens in the browser while the app is on a self-hosted server"
)
expect(
    UniversalLink.destination(of: link("https://preview.minddy.app/home"), server: cloud),
    .browser(link("https://preview.minddy.app/home")),
    "another minddy domain is another server"
)
expect(
    UniversalLink.destination(of: link("https://minddy.app/home"), server: cloud),
    .browser(link("https://minddy.app/home")),
    "the apex is not the selected origin"
)
expect(
    UniversalLink.destination(of: link("https://www.minddy.app:8443/home"), server: cloud),
    .browser(link("https://www.minddy.app:8443/home")),
    "another port is another server"
)
expect(
    UniversalLink.destination(of: link("http://www.minddy.app/home"), server: cloud),
    .browser(link("http://www.minddy.app/home")),
    "another scheme is another server"
)
expect(
    UniversalLink.destination(of: link("https://www.minddy.app//evil.example/home"), server: cloud),
    .browser(link("https://www.minddy.app//evil.example/home")),
    "a path that would read as another host never loads in the app"
)

func expectStored(_ actual: String?, _ expected: String?, _ name: String) {
    if actual == expected {
        print("ok - \(name)")
    } else {
        failures += 1
        print("not ok - \(name): got \(actual ?? "nil"), expected \(expected ?? "nil")")
    }
}

expectStored(
    ServerStore.storedOrigin(forChosen: cloud, cloud: cloud),
    nil,
    "choosing minddy Cloud stores no server"
)
expectStored(
    ServerStore.storedOrigin(forChosen: "https://minddy-min907.vercel.app", cloud: cloud),
    "https://minddy-min907.vercel.app",
    "a server equal to the debug override is stored, so it outlives that launch"
)
for address in ["https://minddy.app", "https://minddy.app/", " https://MINDDY.app ", "https://minddy.app:443", "https://www.minddy.app:443"] {
    expectStored(
        ServerStore.normalize(address).flatMap { ServerStore.storedOrigin(forChosen: $0, cloud: cloud) },
        nil,
        "\(address) is minddy Cloud"
    )
}
for server in ["https://preview.minddy.app", "https://minddy.app:8443", "https://minddy.app.example.com", "https://www.example.com", selfHosted] {
    expectStored(
        ServerStore.storedOrigin(forChosen: server, cloud: cloud),
        server,
        "\(server) is another server"
    )
}

// Registered defaults last for this process only: nothing is written to disk.
func storeEarlierChoice(_ origin: String) {
    UserDefaults.standard.register(defaults: ["minddy.serverOrigin": origin])
}
storeEarlierChoice("https://minddy.app")
expectStored(ServerStore.customOrigin, nil, "a Cloud address stored by an earlier version reads as Cloud")
expectStored(ServerStore.origin, cloud, "the app then loads minddy Cloud")
storeEarlierChoice(selfHosted)
expectStored(ServerStore.customOrigin, selfHosted, "a stored self-hosted server is kept")

// What a failed load leads to: another attempt, the foreground, or the offline
// screen.
func expectStep(_ actual: LoadRecovery.Step, _ expected: LoadRecovery.Step, _ name: String) {
    if actual == expected {
        print("ok - \(name)")
    } else {
        failures += 1
        print("not ok - \(name): got \(actual), expected \(expected)")
    }
}
func urlError(_ code: Int) -> NSError { NSError(domain: NSURLErrorDomain, code: code) }

var recovery = LoadRecovery()
for (index, delay) in LoadRecovery.delays.enumerated() {
    expectStep(
        recovery.step(after: urlError(NSURLErrorNetworkConnectionLost), inBackground: false),
        .retry(after: delay),
        "a lost connection is tried again (\(index + 1))"
    )
}
expectStep(
    recovery.step(after: urlError(NSURLErrorNetworkConnectionLost), inBackground: false),
    .giveUp,
    "a server that stays unreachable shows the offline screen"
)
recovery.reset()
expectStep(
    recovery.step(after: urlError(NSURLErrorTimedOut), inBackground: false),
    .retry(after: LoadRecovery.delays[0]),
    "a loaded page starts a new series of attempts"
)

recovery = LoadRecovery()
for _ in 0...LoadRecovery.delays.count {
    expectStep(
        recovery.step(after: NSError(domain: NSPOSIXErrorDomain, code: Int(ECONNABORTED)), inBackground: true),
        .waitForForeground,
        "a failure in the background waits for the foreground"
    )
}
expectStep(
    recovery.step(after: urlError(NSURLErrorNotConnectedToInternet), inBackground: false),
    .retry(after: LoadRecovery.delays[0]),
    "failures in the background use up no attempt"
)

recovery = LoadRecovery()
expectStep(
    recovery.step(after: urlError(NSURLErrorServerCertificateUntrusted), inBackground: false),
    .giveUp,
    "a refused certificate is not tried again"
)
expectStep(
    recovery.step(after: urlError(NSURLErrorCancelled), inBackground: true),
    .ignore,
    "a replaced navigation is not a failure"
)
expectStep(
    recovery.step(after: NSError(domain: "WebKitErrorDomain", code: 102), inBackground: false),
    .ignore,
    "a navigation stopped by the policy is not a failure"
)

if failures > 0 {
    print("\(failures) failed")
    exit(1)
}
