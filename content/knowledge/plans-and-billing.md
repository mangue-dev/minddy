---
id: plans-and-billing
title: Plans, usage, and personal API keys
summary: Understand plans, included AI usage, and bring-your-own-key operation.
category: billing
audience: end-user
tags: [pricing, plans, billing, usage, byok, api key]
lastReviewed: 2026-12-29
---

minddy Cloud has two plans, Free and Cloud. Both include the MCP server, Numo conversations, contextual actions, and routines. Plans differ in workspace capacity, included AI usage, and storage; no plan limits which model an account can choose; use the current account information or pricing page for exact values instead of inventing a limit.

Included usage covers Numo's work and the other AI features: conversation reasoning and Minddy tool calls, routines, automation steps, voice dictation, feedback processing, and the security scan of pull requests. The billing page splits consumption into Routines, Numo, Voice dictation, Feedback, Automations, and Pull request security. Coding agents the user runs outside minddy and connects through MCP use their own subscription or API account, not minddy's included usage. When the monthly budget or a routine's per-run cap is reached, that AI work pauses without an automatic overage charge; completed work remains in the conversation.

The billing page also has a Storage section: how much of the storage included in the plan the account uses, split into issue and objective attachments, page files, images in text, Numo files, pull request attachments, and the data of the projects the account owns (issues, pages, comments and history). Storage is charged to the owner of the project. When it is full, new files are refused until the owner frees space or changes plan; writing issues, pages and comments still works.

Users can connect several compatible personal API keys and assign text, transcription, and embedding calls to different providers. They can also choose which AI surfaces use each key: Numo conversations and comments, automations, voice dictation, and feedback processing. The assigned provider bills compatible model calls made with that key, so those calls do not count against minddy's included AI usage. Model types without an assignment, surfaces a key does not cover, and accounts without a key stay on the minddy service and its plan usage.
