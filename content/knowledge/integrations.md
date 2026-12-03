---
id: integrations
title: Integrations and public API
summary: Connect a project to external apps, repositories, and webhooks.
category: developer
audience: developer
tags: [api, integration, webhook, github, gitlab, repository, discord]
lastReviewed: 2026-12-03
---

minddy can link GitHub or GitLab repositories to a project. Repository linking gives Numo pull-request context, lets minddy attach pull requests to issues, and makes the repository's skills available to Numo. Numo does not change repository code; coding agents connected through MCP do that work. Git credentials are reusable across projects after a user connects the provider account. Project settings → Git can also enable an issue sync for a linked repository: its forge issues are imported (landing in triage) and kept in step with webhooks, with the open/closed state of issues mirroring in both directions.

Project integrations accept server-to-server input. An issues integration creates incoming work in triage; a feedback integration creates feedback posts. Integration keys are shown once to the user and must be kept server-side. Webhooks are outbound project notifications whose destination is configured by the project owner. The public API is for an app's own tools to create issues and feedback in minddy.

A project owner can connect a Discord server in Project settings → Integrations and choose one channel. minddy then posts each new issue and each status change to that channel, with the issue identifier, its title and a link. Descriptions and comments are not sent. Everyone who reads the channel sees the titles. The Discord card only appears on an instance that has a Discord application configured. In a connected server, a project member can also ask Numo by mentioning the bot or with the /numo command, after linking their Discord account in Account settings → Numo → Discord. Numo then works with that member's rights in the connected project, for example to create an issue, and replies in the channel, where everyone who reads it sees the answer.
