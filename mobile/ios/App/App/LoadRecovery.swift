import Foundation

/// What the shell does when a page of the server fails to load (MIN-1442).
///
/// A phone coming back to the app has often just lost its connections: iOS
/// closed them in the background, or the radio is still waking up. The next
/// attempt, a moment later, succeeds. Only a failure that lasts, or one that
/// another attempt cannot change, deserves the offline screen.
struct LoadRecovery {
    enum Step: Equatable {
        /// The navigation was replaced or stopped on purpose: nothing failed.
        case ignore
        /// Load the page again after this delay, in seconds.
        case retry(after: TimeInterval)
        /// Load the page again once the app is back in the foreground.
        case waitForForeground
        /// Show the offline screen.
        case giveUp
    }

    /// The pause before each new attempt. Their sum is what a person without
    /// any network waits before the offline screen.
    static let delays: [TimeInterval] = [0.3, 1, 2]

    private var attempts = 0

    mutating func step(after error: Error, inBackground: Bool) -> Step {
        let failure = error as NSError
        if Self.isInterruption(failure) { return .ignore }
        guard Self.isTransient(failure) else { return .giveUp }
        // An attempt made in the background says nothing about the server.
        if inBackground { return .waitForForeground }
        guard attempts < Self.delays.count else { return .giveUp }
        defer { attempts += 1 }
        return .retry(after: Self.delays[attempts])
    }

    /// The next failure starts a new series of attempts.
    mutating func reset() {
        attempts = 0
    }

    /// A navigation replaced by another one, or stopped by the navigation
    /// policy (WebKit's "frame load interrupted").
    private static func isInterruption(_ failure: NSError) -> Bool {
        (failure.domain == NSURLErrorDomain && failure.code == NSURLErrorCancelled)
            || (failure.domain == "WebKitErrorDomain" && failure.code == 102)
    }

    /// Whether the same request can succeed a moment later. A refused
    /// certificate or an invalid address cannot.
    private static func isTransient(_ failure: NSError) -> Bool {
        switch failure.domain {
        case NSURLErrorDomain:
            return [
                NSURLErrorNetworkConnectionLost,
                NSURLErrorNotConnectedToInternet,
                NSURLErrorTimedOut,
                NSURLErrorCannotConnectToHost,
                NSURLErrorCannotFindHost,
                NSURLErrorDNSLookupFailed,
                NSURLErrorSecureConnectionFailed,
                NSURLErrorDataNotAllowed
            ].contains(failure.code)
        case NSPOSIXErrorDomain:
            // Sockets iOS closed while the app was in the background.
            return [ECONNABORTED, ECONNRESET, ENOTCONN].contains(Int32(failure.code))
        default:
            return false
        }
    }
}
