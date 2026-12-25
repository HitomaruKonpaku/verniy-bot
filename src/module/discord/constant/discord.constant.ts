import { ClientOptions, GatewayIntentBits, Options } from 'discord.js'

export const DISCORD_CLIENT_OPTIONS: ClientOptions = {
  intents: [
    GatewayIntentBits.Guilds,
  ],
  makeCache: Options.cacheWithLimits({
    ...Options.DefaultMakeCacheSettings,
    MessageManager: 0,
    ReactionManager: 0,
    ReactionUserManager: 0,
    PresenceManager: 0,
    VoiceStateManager: 0,
    GuildEmojiManager: 0,
    GuildStickerManager: 0,
    GuildBanManager: 0,
    GuildInviteManager: 0,
    GuildScheduledEventManager: 0,
    StageInstanceManager: 0,
    AutoModerationRuleManager: 0,
    ThreadMemberManager: 0,
    GuildMemberManager: {
      maxSize: 0,
      keepOverLimit: (member) => member.id === member.client.user?.id,
    },
  }),
  sweepers: {
    ...Options.DefaultSweeperSettings,
    threads: {
      interval: 1800,
      lifetime: 3600,
    },
    users: {
      interval: 1800,
      filter: () => (user) => user.id !== user.client.user?.id,
    },
  },
}
