const { SlashCommandBuilder } = require("discord.js");
const { resolveQuery } = require("../utils/youtube");
const { playTrack } = require("../music/player");
const { AudioPlayerStatus } = require("@discordjs/voice");

async function handlePlay(interaction, connectToUserChannel, getMusicState) {
  await interaction.deferReply();
  const query = interaction.options.getString("query", true);
  const state = await connectToUserChannel(interaction);
  const resolvedTracks = await resolveQuery(query);

  if (state.queue.length + resolvedTracks.length > 100) {
    await interaction.editReply("Queue is too full! (Max 100 songs). Please clear it first.");
    return;
  }

  state.queue.push(...resolvedTracks);

  if (state.player.state.status !== AudioPlayerStatus.Playing) {
    const current = state.queue[0];
    playTrack(state, current.query);
    await interaction.editReply(`Now playing: **${current.title}**`);
  } else {
    await interaction.editReply(
      `Added ${resolvedTracks.length} track(s) to the queue.`,
    );
  }
}

async function handleQueue(interaction, connectToUserChannel, getMusicState) {
  const state = getMusicState(interaction.guildId);
  if (!state || !state.queue || state.queue.length === 0) {
    await interaction.reply("The queue is empty.");
    return;
  }
  const list = state.queue.map((t, i) => `${i + 1}. ${t.title}`).join("\n");
  await interaction.reply(`**Current Queue:**\n${list}`);
}

async function handleLoop(interaction, connectToUserChannel, getMusicState) {
  const state = getMusicState(interaction.guildId);
  if (!state || !state.queue || state.queue.length === 0) {
    await interaction.reply({
      content: "There is no track to loop. Use `/play` first.",
      ephemeral: true,
    });
    return;
  }
  state.loop = !state.loop;
  await interaction.reply(state.loop ? "Loop enabled." : "Loop disabled.");
}

async function handleStop(interaction, connectToUserChannel, getMusicState, stopProcesses) {
  const state = getMusicState(interaction.guildId);
  state.loop = false;
  state.queue = [];
  state.player.stop();
  stopProcesses(state);
  await interaction.reply("Playback stopped and queue cleared.");
}

async function handleSkip(interaction, connectToUserChannel, getMusicState, stopProcesses, playTrack) {
  const state = getMusicState(interaction.guildId);
  if (state.queue.length <= 1) {
    await interaction.reply("There are no more songs in the queue to skip to.");
    return;
  }
  state.loop = false;
  state.queue.shift();
  const next = state.queue[0];
  playTrack(state, next.query);
  await interaction.reply(`Skipped! Now playing: **${next.title}**`);
}

async function handleLeave(interaction, connectToUserChannel, getMusicState, stopProcesses) {
  const state = getMusicState(interaction.guildId);
  if (!state) {
    await interaction.reply("I'm not currently in any voice channel.");
    return;
  }
  state.loop = false;
  state.queue = [];
  state.player.stop();
  stopProcesses(state);
  if (state.connection) {
    state.connection.destroy();
    state.connection = null;
  }
  await interaction.reply("Left the voice channel.");
}

async function handleHelp(interaction) {
  const helpText =
    `**Available Commands:**\n` +
    `🎵 \`/play query: <search/link>\` - Play a song or playlist\n` +
    `📜 \`/queue\` - Show upcoming songs\n` +
    `⏭️ \`/skip\` - Skip current song\n` +
    `🔁 \`/loop\` - Toggle repeat mode\n` +
    `🛑 \`/stop\` - Stop music & clear queue\n` +
    `🚪 \`/leave\` - Stop & leave channel\n` +
    `❓ \`/help\` - Show this menu`;
  await interaction.reply(helpText);
}

const commands = [
  new SlashCommandBuilder()
    .setName("play")
    .setDescription("Join and play audio")
    .addStringOption((o) =>
      o.setName("query").setDescription("URL or search").setRequired(true),
    ),
  new SlashCommandBuilder().setName("queue").setDescription("List the queue"),
  new SlashCommandBuilder().setName("loop").setDescription("Toggle loop"),
  new SlashCommandBuilder().setName("stop").setDescription("Stop and clear"),
  new SlashCommandBuilder().setName("skip").setDescription("Skip song"),
  new SlashCommandBuilder().setName("leave").setDescription("Stop and leave"),
  new SlashCommandBuilder()
    .setName("help")
    .setDescription("Show all available commands"),
].map((c) => c.toJSON());

module.exports = {
  commands,
  handlers: {
    play: handlePlay,
    queue: handleQueue,
    loop: handleLoop,
    stop: handleStop,
    skip: handleSkip,
    leave: handleLeave,
    help: handleHelp,
  },
};
