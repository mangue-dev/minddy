// Registers the slash commands of the Discord application (MIN-948).
//
// Run it once after creating the application, and again whenever the command
// list below changes:
//
//   DISCORD_APPLICATION_ID=... DISCORD_BOT_TOKEN=... node scripts/discord-register-commands.mjs
//
// It overwrites the application's global command list with this one.
import path from "node:path";
import { fileURLToPath } from "node:url";

const STRING_OPTION = 3;
const GUILD_INSTALL = 0;
const GUILD_CONTEXT = 0;

export const DISCORD_COMMANDS = [
  {
    name: "numo",
    description: "Ask Numo about the project connected to this server",
    description_localizations: {
      fr: "Interroger Numo sur le projet connecté à ce serveur",
      de: "Numo zum Projekt fragen, das mit diesem Server verbunden ist",
      "es-ES": "Pregunta a Numo sobre el proyecto conectado a este servidor",
      it: "Chiedi a Numo del progetto collegato a questo server",
      "pt-BR": "Pergunte ao Numo sobre o projeto conectado a este servidor",
    },
    // A server command only: outside a server there is no linked project.
    integration_types: [GUILD_INSTALL],
    contexts: [GUILD_CONTEXT],
    options: [
      {
        type: STRING_OPTION,
        name: "message",
        description: "Your question or request",
        description_localizations: {
          fr: "Votre question ou votre demande",
          de: "Deine Frage oder Anfrage",
          "es-ES": "Tu pregunta o petición",
          it: "La tua domanda o richiesta",
          "pt-BR": "Sua pergunta ou pedido",
        },
        required: true,
      },
    ],
  },
];

export async function registerDiscordCommands({
  applicationId,
  token,
  fetchImpl = fetch,
}) {
  const response = await fetchImpl(
    `https://discord.com/api/v10/applications/${applicationId}/commands`,
    {
      method: "PUT",
      headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(DISCORD_COMMANDS),
    },
  );
  if (!response.ok) {
    throw new Error(`Discord refused the command list (HTTP ${response.status}).`);
  }
  return DISCORD_COMMANDS.map((command) => command.name);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const applicationId = process.env.DISCORD_APPLICATION_ID?.trim();
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  if (!applicationId || !token) {
    console.error("Set DISCORD_APPLICATION_ID and DISCORD_BOT_TOKEN.");
    process.exit(1);
  }
  const names = await registerDiscordCommands({ applicationId, token });
  console.log(`Registered: ${names.map((name) => `/${name}`).join(", ")}`);
}
