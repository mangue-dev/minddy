---
id: integrations
title: Integrations and public API
summary: Connect a project to external apps, repositories, and webhooks.
category: developer
audience: developer
tags: [api, integration, webhook, github, gitlab, repository]
lastReviewed: 2026-12-30
---

minddy can link several GitHub and GitLab repositories to the same project. The project owner adds each one with “Link a repository” in Project settings → Git, and each one has its own issue sync and its own Unlink button. Repository linking gives Numo pull-request context, lets minddy attach pull requests to issues, and makes the repositories' skills available to Numo. Numo does not change repository code; coding agents connected through MCP do that work. Git credentials are reusable across projects after a user connects the provider account. Project settings → Git can also enable an issue sync for a linked repository: its forge issues are imported (landing in triage) and kept in step with webhooks, with the open/closed state of issues mirroring in both directions.

Each open pull request of a linked repository is scanned for security risks at every new commit, unless the project owner turns off “Scan pull requests for security risks” in Project settings → Git. The scan sends the changed code to the AI provider of the pull request's author, when they are a member with a connected Git account, or else of the project owner; it needs a decision model in that person's AI settings. The result is the Security row of the pull request in minddy: files to check, or “Nothing flagged”, which does not prove the code is safe. A small model does it, so a finding is to be verified before any change. It posts nothing on the forge and never blocks merging.

Project integrations accept server-to-server input. An issues integration creates incoming work in triage; a feedback integration creates feedback posts. Integration keys are shown once to the user and must be kept server-side. Webhooks are outbound project notifications whose destination is configured by the project owner. The public API is for an app's own tools to create issues and feedback in minddy.
