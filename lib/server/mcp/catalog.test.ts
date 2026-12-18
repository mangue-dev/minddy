import { describe, expect, it } from "vitest";
import { mcpToolCatalog } from "./catalog";
import { MCP_FULL_USAGE_GUIDE } from "./instructions";

/**
 * The catalog is read from the REAL tool registration (catalog.ts), which is
 * what `/llms.txt` and the MCP server card serve. These tests hold what the
 * catalog must SAY for an agent to use a tool well: which parameters are
 * required, and which other tools a description or the usage guide points to.
 * The exact text is frozen by catalog-snapshot.test.ts.
 */

const tool = (name: string) => {
  const found = mcpToolCatalog().find((t) => t.name === name);
  expect(found, `${name} is not registered`).toBeDefined();
  return found!;
};

const param = (name: string, paramName: string) => {
  const found = tool(name).params.find((p) => p.name === paramName);
  expect(found, `${name} has no "${paramName}" parameter`).toBeDefined();
  return found!;
};

describe("MCP catalog: partial plan edits (MIN-186)", () => {
  it("announces minddy_append_to_plan with a required markdown and an optional section", () => {
    expect(tool("minddy_append_to_plan").readOnly).toBe(false);
    // The issue reference names its project (MIN-952).
    expect(param("minddy_append_to_plan", "project_id").required).toBe(false);
    expect(param("minddy_append_to_plan", "issue").required).toBe(true);
    expect(param("minddy_append_to_plan", "markdown").required).toBe(true);
    expect(param("minddy_append_to_plan", "section").required).toBe(false);
  });

  it("announces minddy_edit_issue_text as old_string → new_string", () => {
    expect(tool("minddy_edit_issue_text").readOnly).toBe(false);
    expect(param("minddy_edit_issue_text", "project_id").required).toBe(false);
    for (const required of ["issue", "field", "old_string", "new_string"]) {
      expect(param("minddy_edit_issue_text", required).required).toBe(true);
    }
    expect(param("minddy_edit_issue_text", "replace_all").required).toBe(false);
    // new_string accepts the empty string: this is how we DELETE a passage.
    expect(param("minddy_edit_issue_text", "new_string").description).toMatch(/empty/i);
  });

  it("steers minddy_update_issues away from rewriting an existing plan", () => {
    const description = tool("minddy_update_issues").description ?? "";
    expect(description).toContain("minddy_edit_issue_text");
    expect(description).toContain("minddy_append_to_plan");
  });

  it("names the three partial edits in the usage guide", () => {
    for (const name of [
      "minddy_append_to_plan",
      "minddy_edit_issue_text",
      "minddy_update_plan_task",
    ]) {
      expect(MCP_FULL_USAGE_GUIDE).toContain(name);
    }
  });
});

/**
 * What the MCP audit of 2026-08-06 found out of step with the feedback
 * feature, and must stay in step with it.
 */
describe("MCP catalog: feedback says what the app does", () => {
  it("exposes every board configuration option", () => {
    for (const optional of [
      "enabled",
      "generate_sso_secret",
      "show_categories",
      "show_views",
      "visible_view_ids",
      "show_pages",
      "visible_page_ids",
      "allow_comments",
    ]) {
      expect(param("minddy_configure_feedback_board", optional).required).toBe(false);
    }
    expect(param("minddy_configure_feedback_board", "visible_view_ids").description).toMatch(
      /shared view ids/i
    );
    expect(param("minddy_configure_feedback_board", "visible_page_ids").description).toMatch(
      /published page ids/i
    );
  });

  it("announces minddy_update_feedback with optional fields, in the usage guide", () => {
    expect(tool("minddy_update_feedback").readOnly).toBe(false);
    for (const optional of ["status", "is_public", "review_state"]) {
      expect(param("minddy_update_feedback", optional).required).toBe(false);
    }
    expect(MCP_FULL_USAGE_GUIDE).toContain("minddy_update_feedback");
  });

  it("no longer calls the comment thread team-only (MIN-196)", () => {
    // The thread carries two visibilities: "internal, team-only" hid the
    // visitors' public replies from the agent.
    expect(MCP_FULL_USAGE_GUIDE).not.toContain("team-only comment thread");
    expect(tool("minddy_get_feedback").description).toContain("visibility");
  });
});

/**
 * An agent has no sense of what a comment is here: measured on 2026-08-06,
 * comments written through the MCP had a median of 2,555 characters against
 * 177 for those written by hand, fourteen times longer, with headings and
 * sections where the thread carries sentences. The only place that could tell
 * it said nothing (`body` was "Markdown."). The brevity rule must be in the
 * description AND in the field, with a number: an adjective alone limits
 * nothing.
 */
describe("MCP catalog: a comment is short", () => {
  const bodyParam = {
    minddy_add_comment: "body",
    minddy_add_feedback_comment: "body",
    minddy_add_objective_comment: "body",
  };

  for (const [name, field] of Object.entries(bodyParam)) {
    it(`caps ${name} in its description and in ${field}`, () => {
      expect(tool(name).description).toContain("1000 characters");
      expect(param(name, field).description).toMatch(/1000 characters/);
      expect(param(name, field).description).toMatch(/no headings/i);
    });
  }

  it("also caps the public reply of minddy_respond_feedback", () => {
    expect(tool("minddy_respond_feedback").description).toMatch(/KEEP IT SHORT/);
    expect(param("minddy_respond_feedback", "response").description).toMatch(
      /two or three sentences/i
    );
  });
});

/**
 * MIN-184: an attachment became a RESOURCE, a file OR a link. The catalog
 * must say both halves: an agent that only reads "attach a file" never tries
 * to attach a link, and the feature does not exist for it.
 */
describe("MCP catalog: resources", () => {
  it("announces both exclusive halves of minddy_add_resource", () => {
    const description = tool("minddy_add_resource").description ?? "";
    expect(description).toMatch(/file/i);
    expect(description).toMatch(/link/i);
    // None of the four content fields is required: the handler enforces the
    // exclusivity, which a schema cannot express.
    for (const optional of ["url", "file_name", "mime_type", "content_base64"]) {
      expect(param("minddy_add_resource", optional).required).toBe(false);
    }
    expect(param("minddy_add_resource", "issue").required).toBe(true);
    expect(param("minddy_add_resource", "project_id").required).toBe(false);
  });

  it("reads minddy_get_resource by resource_id, and says what a link returns", () => {
    expect(tool("minddy_get_resource").readOnly).toBe(true);
    expect(param("minddy_get_resource", "resource_id").required).toBe(true);
    expect(tool("minddy_get_resource").description).toMatch(/LINK/);
  });

  it("names resources in the usage guide, and no longer attachments", () => {
    expect(MCP_FULL_USAGE_GUIDE).toContain("minddy_add_resource");
    expect(MCP_FULL_USAGE_GUIDE).toContain("minddy_get_resource");
    expect(MCP_FULL_USAGE_GUIDE).not.toContain("minddy_add_attachment");
    expect(MCP_FULL_USAGE_GUIDE).not.toContain("minddy_get_attachment");
  });

  it("announces resources, both kinds, in the READ tools", () => {
    for (const name of ["minddy_get_issue", "minddy_list_objectives"]) {
      const description = tool(name).description ?? "";
      expect(description, `${name} does not mention resources`).toMatch(/resource/i);
      expect(description, `${name} does not mention links`).toMatch(/link/i);
    }
  });
});

/**
 * An agent fills in what it is ASKED to fill in, and "only title is required",
 * what `minddy_create_issue` used to say, read as permission to send a title
 * alone. Issues arrived without priority, effort, category or relations: the
 * schema was never the problem, the instruction was.
 *
 * The expectation must be written where a model reads it (the tool
 * description, the description of EACH field concerned, and the usage guide),
 * and filling in must not cost a round trip (categories by name, relations set
 * in the creation call).
 */
describe("MCP catalog: a created issue arrives filled in", () => {
  it("asks minddy_create_issue to fill the issue, not merely allows it", () => {
    const description = tool("minddy_create_issue").description ?? "";
    expect(description).toContain("FILL THE TICKET");
    // What was missing in the real issues, named one by one.
    for (const field of ["priority", "effort", "description", "categor", "relations"]) {
      expect(description, `the field "${field}" is not asked for`).toContain(field);
    }
    // The assignment rule is a DECISION (MIN-201): the named person, the
    // owner on a solo project, nobody otherwise. An agent that assigns at
    // random is worse than an unassigned issue.
    expect(param("minddy_create_issue", "assignee_id").description).toMatch(
      /single-member project, the owner/i
    );
  });

  it("asks for priority and effort in THEIR fields, not only in the prose", () => {
    for (const field of ["priority", "effort"]) {
      expect(
        param("minddy_create_issue", field).description,
        `${field} does not say one is always expected`
      ).toMatch(/ALWAYS/);
    }
  });

  it("makes filling cheaper than a round trip: categories by name", () => {
    for (const name of ["minddy_create_issue", "minddy_update_issues"]) {
      expect(tool(name).description, `${name} does not mention category_names`).toMatch(
        /category_names/
      );
    }
    expect(param("minddy_create_issue", "category_names").required).toBe(false);
    // An invented name must not disappear silently: it returns to the agent.
    expect(param("minddy_create_issue", "category_names").description).toMatch(
      /categories_unmatched/
    );
  });

  it("sets relations IN the creation call, siblings included", () => {
    expect(param("minddy_create_issue", "relations").required).toBe(false);
    expect(param("minddy_create_issue", "relations").description).toMatch(/sub:N/);
    expect(tool("minddy_create_issue").description).toMatch(/sub:N/);
  });

  it("names relations in the issue READ", () => {
    // minddy_get_issue already returned them without saying so: an agent
    // that only reads the description does not know the concept exists.
    const description = tool("minddy_get_issue").description ?? "";
    expect(description).toMatch(/relations/);
    expect(description).toMatch(/blocked_by/);
    expect(description).toContain("minddy_link_issues");
  });

  it("writes the fill-in rule in the usage guide", () => {
    expect(MCP_FULL_USAGE_GUIDE).toContain("FILL WHAT YOU CREATE");
    expect(MCP_FULL_USAGE_GUIDE).toContain("minddy_link_issues");
    expect(MCP_FULL_USAGE_GUIDE).toContain("category_names");
  });

  it("asks for a filled objective too", () => {
    const description = tool("minddy_create_objective").description ?? "";
    expect(description).toContain("FILL IT");
    expect(description).toMatch(/description/);
    expect(description).toMatch(/lead_user_id/);
    // An objective without issues has a dead progress bar: the tool must say
    // where to link them.
    expect(description).toContain("minddy_update_issues");
  });
});

/**
 * Objectives carry a comment thread, an activity
 * (20260728091000_objective_activity.sql, polymorphic tables), a description
 * and resources, and the MCP surface once exposed none of them. Both halves
 * must exist, and the write must point to the read first.
 */
describe("MCP catalog: an objective is read and commented on", () => {
  it("exposes minddy_get_objective as a read, by objective_id", () => {
    expect(tool("minddy_get_objective").readOnly).toBe(true);
    for (const required of ["project_id", "objective_id"]) {
      expect(param("minddy_get_objective", required).required).toBe(true);
    }
    const description = tool("minddy_get_objective").description ?? "";
    // What the list does not carry, which is why a single read exists.
    for (const carried of ["description", "COMMENT", "progress", "activity"]) {
      expect(description, `${carried} missing from the description`).toMatch(
        new RegExp(carried, "i")
      );
    }
  });

  it("exposes minddy_add_objective_comment as a write that points to the read first", () => {
    expect(tool("minddy_add_objective_comment").readOnly).toBe(false);
    for (const required of ["project_id", "objective_id", "body"]) {
      expect(param("minddy_add_objective_comment", required).required).toBe(true);
    }
    const description = tool("minddy_add_objective_comment").description ?? "";
    expect(description).toContain("minddy_get_objective");
    // The split with the issue comment, said explicitly.
    expect(description).toContain("minddy_add_comment");
  });

  it("names both in the usage guide", () => {
    for (const name of ["minddy_get_objective", "minddy_add_objective_comment"]) {
      expect(MCP_FULL_USAGE_GUIDE).toContain(name);
    }
  });

  it("announces the truncated list description, and where to read the whole one", () => {
    const description = tool("minddy_list_objectives").description ?? "";
    expect(description).toMatch(/TRUNCATED/i);
    expect(description).toContain("minddy_get_objective");
  });
});

describe("MCP catalog: issue comment threads", () => {
  it("lets an agent reply inside a thread of the issue (MIN-818)", () => {
    expect(param("minddy_add_comment", "parent_comment_id").required).toBe(false);
    expect(param("minddy_add_comment", "parent_comment_id").description).toContain("minddy_get_issue");
    expect(tool("minddy_add_comment").description).toContain("parent_comment_id");
  });
});

/**
 * MIN-273: the page tools. This block guards their announced CONTRACT: what
 * is required, what is not, and above all that each tool says where to send a
 * model about to rewrite a whole document to change a sentence. That is what
 * keeps `minddy_update_page` from becoming the default path again, as
 * `minddy_update_issues` once was for plans.
 */
describe("MCP catalog: pages", () => {
  it("announces reads without side effects and writes as writes", () => {
    expect(tool("minddy_list_pages").readOnly).toBe(true);
    expect(tool("minddy_get_page").readOnly).toBe(true);
    for (const write of [
      "minddy_create_page",
      "minddy_update_page",
      "minddy_append_to_page",
      "minddy_edit_page_text",
      // Commenting is a WRITE even though the document does not change: it
      // notifies people and shows under their page.
      "minddy_add_page_comment",
    ]) {
      expect(tool(write).readOnly).toBe(false);
    }
  });

  it("says where to read an objection, and how to answer it", () => {
    // MIN-282: the body says what was decided, the threads what is disputed.
    // An agent that rewrites without reading them settles a debate nobody
    // asked it to settle; it must know they exist, and that it can reply.
    expect(tool("minddy_get_page").description).toMatch(/threads/i);
    expect(tool("minddy_get_page").description).toContain(
      "minddy_add_page_comment"
    );
    for (const required of ["project_id", "page_id", "body"]) {
      expect(param("minddy_add_page_comment", required).required).toBe(true);
    }
    for (const optional of ["block_id", "parent_comment_id"]) {
      expect(param("minddy_add_page_comment", optional).required).toBe(false);
    }
    // An anchor is reused, never invented: block ids are not in the markdown,
    // and an invented anchor makes a thread that is detached from birth.
    expect(param("minddy_add_page_comment", "block_id").description).toContain(
      "threads"
    );
    expect(tool("minddy_add_page_comment").description).toMatch(
      /never invent a block_id/i
    );
    expect(MCP_FULL_USAGE_GUIDE).toContain("minddy_add_page_comment");
  });

  it("lets an agent close a thread it read, and names the tool where threads are read", () => {
    for (const required of ["project_id", "page_id", "thread_id"]) {
      expect(param("minddy_resolve_page_thread", required).required).toBe(true);
    }
    expect(param("minddy_resolve_page_thread", "resolved").required).toBe(false);
    expect(tool("minddy_resolve_page_thread").readOnly).toBe(false);
    expect(tool("minddy_get_page").description).toContain("minddy_resolve_page_thread");
    expect(MCP_FULL_USAGE_GUIDE).toContain("minddy_resolve_page_thread");
  });

  it("puts in `required` what a small model would otherwise leave out", () => {
    // A field outside `required` of a forced tool call is simply not filled:
    // the title and body of a created page must be there.
    for (const required of ["project_id", "title", "markdown"]) {
      expect(param("minddy_create_page", required).required).toBe(true);
    }
    expect(param("minddy_create_page", "parent_page_id").required).toBe(false);
    expect(param("minddy_create_page", "icon").required).toBe(false);

    for (const required of ["project_id", "page_id", "markdown"]) {
      expect(param("minddy_append_to_page", required).required).toBe(true);
    }
    for (const required of ["project_id", "page_id", "old_string", "new_string"]) {
      expect(param("minddy_edit_page_text", required).required).toBe(true);
    }
    expect(param("minddy_edit_page_text", "replace_all").required).toBe(false);
    expect(param("minddy_edit_page_text", "edits").required).toBe(false);
    // The notebook is patched like a page (MIN-800).
    for (const required of ["old_string", "new_string"]) {
      expect(param("minddy_edit_scratchpad_text", required).required).toBe(true);
    }
    expect(param("minddy_update_objective", "description_edits").required).toBe(false);
    // The empty string DELETES a passage — said where the model reads it.
    expect(param("minddy_edit_page_text", "new_string").description).toMatch(/empty/i);
    // A whole-page write requires nothing beyond its target: changing only
    // the icon is valid.
    for (const optional of ["markdown", "title", "icon", "version"]) {
      expect(param("minddy_update_page", optional).required).toBe(false);
    }
  });

  it("steers minddy_update_page away from rewriting an existing page", () => {
    const description = tool("minddy_update_page").description ?? "";
    expect(description).toContain("minddy_append_to_page");
    expect(description).toContain("minddy_edit_page_text");
    // The concurrent write guardrail, named by its error code.
    expect(description).toContain("page_stale");
    expect(param("minddy_update_page", "version").description).toContain(
      "minddy_get_page"
    );
  });

  it("announces markdown, never ProseMirror JSON", () => {
    for (const name of ["minddy_get_page", "minddy_create_page"]) {
      expect(tool(name).description).toMatch(/markdown/i);
    }
    expect(param("minddy_create_page", "markdown").description).toMatch(
      /Never send ProseMirror JSON/
    );
    // The syntax of a page link: an agent cannot guess it.
    expect(param("minddy_create_page", "markdown").description).toContain(
      "[[page:"
    );
    expect(param("minddy_create_page", "markdown").description).toContain(
      'data-type="callout"'
    );
  });

  it("announces backlinks where a page is read", () => {
    // MIN-279: an agent that opens a spec must see what depends on it, and
    // it only looks if it knows they are there.
    expect(tool("minddy_get_page").description).toMatch(/backlink/i);
  });

  it("says where to start, in the tools and in the usage guide", () => {
    expect(tool("minddy_list_pages").description).toContain("minddy_get_page");
    expect(tool("minddy_get_page").description).toContain("minddy_edit_page_text");
    for (const name of [
      "minddy_list_pages",
      "minddy_get_page",
      "minddy_create_page",
      "minddy_update_page",
      "minddy_append_to_page",
      "minddy_edit_page_text",
    ]) {
      expect(MCP_FULL_USAGE_GUIDE).toContain(name);
    }
  });
});

/**
 * MIN-1030: an image goes INTO a text. The catalog must give an agent the
 * whole path: a tool that returns an address, and the instruction to use it in
 * every field that shows images. A field that stays silent is a surface where
 * the agent keeps describing a screenshot instead of showing it.
 */
describe("MCP catalog: images in texts", () => {
  it("offers minddy_upload_image with exclusive, optional sources", () => {
    const upload = tool("minddy_upload_image");
    expect(upload.readOnly).toBe(false);
    expect(param("minddy_upload_image", "project_id").required).toBe(true);
    for (const source of ["request_upload_url", "upload_id", "content_base64", "resource_id", "sha256", "alt"]) {
      expect(param("minddy_upload_image", source).required, source).toBe(false);
    }
    expect(upload.description).toMatch(/markdown/i);
    expect(upload.description).toContain("minddy_add_resource");
  });

  it("takes videos and steers a file on disk away from retyped bytes (MIN-1209)", () => {
    const { description } = tool("minddy_upload_image");
    expect(description).toMatch(/MP4/);
    expect(description).toContain('"video"');
    expect(description).toContain("request_upload_url");
    expect(description).toMatch(/do not retype/i);
    expect(description).toContain("sha256");
  });

  it("tells every comment body how to show an image", () => {
    const bodies: [string, string][] = [
      ["minddy_add_comment", "body"],
      ["minddy_add_objective_comment", "body"],
      ["minddy_add_feedback_comment", "body"],
      ["minddy_add_page_comment", "body"],
    ];
    for (const [name, field] of bodies) {
      expect(param(name, field).description, name).toContain("minddy_upload_image");
    }
  });

  it("tells descriptions and page bodies too, and no longer says a page takes no upload", () => {
    expect(param("minddy_create_issue", "description").description).toContain("minddy_upload_image");
    expect(param("minddy_create_objective", "description").description).toContain("minddy_upload_image");
    const body = param("minddy_create_page", "markdown").description ?? "";
    expect(body).toContain("minddy_upload_image");
    expect(body).not.toMatch(/cannot upload a file yourself/i);
  });

  it("keeps the public feedback reply free of image guidance", () => {
    // The board is read without a session: a stored image would not load there.
    expect(param("minddy_respond_feedback", "response").description).not.toContain("minddy_upload_image");
  });
});
