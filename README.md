# verniy-bot

Discord tracking bot

- [Twitter](https://twitter.com)
  - User tweet
  - User profile change
  - Spaces
- [TwitCasting](https://twitcasting.tv)
- ~~[YouTube](https://youtube.com)~~
- [Twitch](https://www.twitch.tv)
- [pixivFANBOX](https://fanbox.cc)
- ~~Instagram~~ (unstable)
- ~~TikTok~~ (unstable)

## Links

[![discord](https://img.shields.io/badge/invite-verniy--bot-brightgreen?style=for-the-badge&logo=discord&color=5865F2)](https://discord.com/oauth2/authorize?client_id=422330233035948032&permissions=0&scope=bot%20applications.commands)

## Requirements

- [Node.js](https://nodejs.org) (>=14)
- [Discord bot token](https://discordjs.guide/preparations/setting-up-a-bot-application.html#creating-your-bot)
- [Twitter API v2 bearer token](https://developer.twitter.com/en/docs/twitter-api)
- [TwitCasting API cliend id & secret](https://apiv2-doc.twitcasting.tv)
- [Twitch API cliend id & secret](https://dev.twitch.tv/docs/api)
- Instagram session id

## Commands

### config_var

> Bot config (owner only)

- list
- get
- set

### track_add

> Add or update user tracking

- twitter_tweet
- twitter_profile
- twitter_space
- twitcasting_live
- twitch_live
- twitch_chat
- ~~instagram_post~~
- ~~instagram_story~~
- ~~instagram_profile~~
- tiktok_video

### track_remove

> Remove user tracking

- Same as [track_add](#track_add)

### get

- twitter
  - user
  - space
- twitcasting
  - user
  - movie
- twitch
  - user

## Getting Started

```bash
git clone https://github.com/HitomaruKonpaku/verniy-bot.git
cd verniy-bot
npm install
```

## Usage

1. Clone `config.example.yaml` and rename to `config.yaml`
1. Clone `.env.example` and rename to `.env`
1. Fill out the values in `.env`
   - [Create Discord bot](https://discord.com/developers/applications)
   - Twitter token
   - [TwitCasting token](https://twitcasting.tv/developer.php)
1. Invite bot to your server

   ```txt
   https://discord.com/api/oauth2/authorize?client_id=xxxxx&permissions=0&scope=bot%20applications.commands
   ```

1. Build

   ```bash
   npm run build
   ```

1. Deploy slash commands

   ```bash
   npm run deploy-commands
   ```

1. Run

   ```bash
   npm start
   ```

## Usage (docker)

1. Clone `config.example.yaml` and rename to `config.yaml`
1. Clone `.env.example` and rename to `.env`
1. Fill out the values in `.env`
   - [Create Discord bot](https://discord.com/developers/applications)
   - Twitter token
   - [TwitCasting token](https://twitcasting.tv/developer.php)
1. Invite bot to your server

   ```txt
   https://discord.com/api/oauth2/authorize?client_id=xxxxx&permissions=0&scope=bot%20applications.commands
   ```

1. Run

   ```bash
   docker compose up -d
   ```

## Logging

Logs go into `logs/` (`<env>.YYMMDD.log` and `<env>.YYMMDD_error.log`), one file per day. When the day changes, the previous day's file is gzip-compressed. No file is deleted. If a log file cannot be written, the app stops. Size rotation, retention caps (`LOG_MAX_FILES`, `LOG_ERROR_MAX_FILES`), metadata truncation (`LOG_META_MAX_LENGTH`), and Docker `json-file` log caps in `example/docker-compose.yaml` are opt-in and disabled unless set. Update `.env` and run `/admin reload environment` to reload log levels and `LOG_META_MAX_LENGTH` at runtime (other `LOG_*` options are read at startup).

| Variable | Default | Description |
| --- | --- | --- |
| `LOG_LEVEL` | `info` (console), `verbose` (file) | Override default level for both console and main file (`error`, `warn`, `info`, `http`, `verbose`, `debug`, `silly`) |
| `LOG_CONSOLE_LEVEL` | `LOG_LEVEL` or `info` (`debug` if `NODE_ENV` unset) | Override console log level |
| `LOG_FILE_LEVEL` | `LOG_LEVEL` or `verbose` | Override main file log level |
| `LOG_FILE_ENABLED` | `true` | Set `false` for stdout-only logging (no log files written) |
| `LOG_DIR` | `./logs` | Directory for log and audit files |
| `LOG_DATE_PATTERN` | `YYMMDD` | Date pattern for daily rotation |
| `LOG_MAX_SIZE` | `unlimited` | Optional max main log size before rotating (`k`/`m`/`g`, bytes, or `0`/`unlimited` to disable) |
| `LOG_MAX_FILES` | `unlimited` | Optional max main log files to keep (count e.g. `14`, or days e.g. `14d`) |
| `LOG_ERROR_MAX_SIZE` | `unlimited` | Optional max error log size before rotating (`k`/`m`/`g`, bytes, or `0`/`unlimited` to disable) |
| `LOG_ERROR_MAX_FILES` | `unlimited` | Optional max error log files to keep (count or days) |
| `LOG_ZIP_ARCHIVE` | `true` | Gzip-compress the previous day's log files |
| `LOG_META_MAX_LENGTH` | `unlimited` | Optional max serialized metadata characters per log entry |
