require("dotenv").config();
const {
  Client,
  GatewayIntentBits,
  Events,
  PermissionsBitField,
} = require("discord.js");
const {
  joinVoiceChannel,
  createAudioPlayer,
  AudioPlayerStatus,
  NoSubscriberBehavior,
  VoiceConnectionStatus,
  entersState,
} = require("@discordjs/voice");
const { stopProcesses, playTrack } = require("./src/music/player");
const { commands, handlers } = require("./src/commands");

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
});

const musicStates = new Map();

// Cleanup interval to prevent memory leaks from stale guild states
setInterval(() => {
  const now = Date.now();
  for (const [guildId, state] of musicStates.entries()) {
    if (state.lastActive && now - state.lastActive > 600000) { // 10 minutes
      console.log(`[Cleanup] Removing stale state for guild ${guildId}`);
      stopProcesses(state);
      musicStates.delete(guildId);
    }
  }
}, 300000); // Run every 5 minutes

function getMusicState(guildId) {
  if (!musicStates.has(guildId)) {
    const player = createAudioPlayer({
      behaviors: { noSubscriber: NoSubscriberBehavior.Pause },
    });

    const state = {
      player,
      connection: null,
      ytProcess: null,
      ffmpegProcess: null,
      queue: [],
      loop: false,
      lastActive: Date.now(),
    };

    player.on(AudioPlayerStatus.Idle, () => {
      stopProcesses(state);
      if (state.loop && state.queue.length > 0) {
        playTrack(state, state.queue[0].query);
      } else if (state.queue.length > 1) {
        state.queue.shift();
        playTrack(state, state.queue[0].query);
      }
    });

    musicStates.set(guildId, state);
  }
  return musicStates.get(guildId);
}

async function connectToUserChannel(interaction) {
  if (!interaction.member) {
    throw new Error("Could not find member information.");
  }
  const voiceChannel = interaction.member.voice.channel;
  if (!voiceChannel) throw new Error("Join a voice channel first.");

  const permissions = voiceChannel.permissionsFor(client.user);
  if (
    !permissions.has(PermissionsBitField.Flags.Connect) ||
    !permissions.has(PermissionsBitField.Flags.Speak)
  ) {
    throw new Error("I need Connect and Speak permissions.");
  }

  const state = getMusicState(interaction.guildId);
  state.lastActive = Date.now();

  // If already connected to the correct channel and Ready, skip everything
  if (
    state.connection &&
    state.connection.joinConfig.channelId === voiceChannel.id &&
    state.connection.state.status === VoiceConnectionStatus.Ready
  ) {
    return state;
  }

  if (
    state.connection &&
    state.connection.joinConfig.channelId !== voiceChannel.id
  ) {
    state.connection.destroy();
    state.connection = null;
  }

  if (!state.connection) {
    state.connection = joinVoiceChannel({
      channelId: voiceChannel.id,
      guildId: interaction.guildId,
      adapterCreator: interaction.guild.voiceAdapterCreator,
    });
    try {
      await entersState(state.connection, VoiceConnectionStatus.Ready, 30_000);
    } catch (e) {
      state.connection.destroy();
      state.connection = null;
      throw new Error("Timed out trying to connect to voice channel.");
    }
    state.connection.subscribe(state.player);
  }
  return state;
}

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`Logged in as ${readyClient.user.tag}`);
  try {
    await readyClient.application.commands.set(commands);
    console.log("Global slash commands registered.");
  } catch (error) {
    console.error("Failed to register slash commands:", error);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  if (!interaction.guildId) {
    await interaction
      .reply({
        content: "Server only.",
        ephemeral: true,
      })
      .catch(() => {});
    return;
  }

  try {
    const handler = handlers[interaction.commandName];
    if (!handler) return;

    await handler(
      interaction,
      connectToUserChannel,
      getMusicState,
      stopProcesses,
      playTrack,
    );
  } catch (error) {
    console.error(`[Interaction Error] ${error.message}`);

    if (error.code === 10062) {
      console.log(
        "[Interaction] Interaction expired or unknown, skipping reply.",
      );
      return;
    }

    const msg = `Error: ${error.message}`;
    try {
      if (interaction.deferred || interaction.replied) {
        await interaction.editReply(msg);
      } else {
        await interaction.reply({ content: msg, ephemeral: true });
      }
    } catch (replyError) {
      console.error("[Reply Error] Could not send error message to Discord.");
    }
  }
});

process.on("unhandledRejection", (reason) => {
  console.error("[Unhandled Rejection] Caught:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("[Uncaught Exception] Caught:", err);
});

const token = process.env.DISCORD_TOKEN || secrets.DISCORD_TOKEN;

if (!token) {
  console.error(
    "Error: No Discord token found. Please provide DISCORD_TOKEN or GITHUB_TOKEN in your environment.",
  );
  process.exit(1);
}
client.login(token);
