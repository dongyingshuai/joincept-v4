import { after } from "next/server";
import { actorFrom, ownIdentities, switchIdentity, withActor } from "@/server/actor";
import { addPostComment, changePost, changePostComment, feedPage, follow, getPost, postInteractionState, requirePublished, savePost, setConnectionPrivacy, socialGraph, socialPage, setCommentLike, togglePost, topics } from "@/server/community";
import { applyClaim, applyVerification, decideClaim, decideVerification, myClaim, myVerifications, parseReviewState, reviewQueue } from "@/server/claims";
import { getPaper, importPaper, paperInteractionState, paperLibrary, prepareImport, togglePaperLike, verifiedPapers } from "@/server/papers";
import { addPaperComment, discussion, paperPreferences, withdrawPaperComment } from "@/server/discussion";
import { backgroundDelivery, inbox, notificationPreferences, readNotifications, setNotificationPreference } from "@/server/notifications";
import {
  announce, changeGroupChat, createGroup, editGroup, groupChat, groupDirectory, groupPage, groupPostPage, invitations, invite, joinGroup, leaveGroup, manageMember, sendGroupMessage, writeGroupComment, writeGroupPost,
} from "@/server/groups";
import { accountSecurity, changeDirectConversation, clearDirectConversation, conversations, directConversationSettings, directMessagePreferences, messages, searchDirectConversation, sendMessage, setDirectMessagePolicy, withdrawMessage } from "@/server/messages";
import { appealAction, caseHistory, decideAppeal, decideReport, moderationQueue, reportContent, restrictedLookup } from "@/server/moderation";
import { parseSearchType, searchSite, searchSuggestions } from "@/server/search";
import { searchMyContent, searchMyMessages } from "@/server/private-search";
import { pageNumber } from "@/server/pagination";
import { getImage } from "@/server/media";
import { commentRegion } from "@/server/comment-region";
import { failure, missing, privateHeaders, RequestError, requestData, returnLocation } from "@/server/http";
import { discoveryInterest, discoverySuggestions, recordDiscoveryVisit, savedPapers, setDiscoveryPreference, togglePaperBookmark } from "@/server/discovery";
import { enforceWriteLimit } from "@/server/throttle";
import { editProfile, lookupProfile, ownProfileDetails, previewPublicProfile, publicProfileCover, searchPublicProfiles } from "@/server/profiles";

const actions = {
  "profiles/edit": editProfile,
  "posts/save": savePost,
  "posts/comment": addPostComment,
  "posts/comments/edit": (...args: Parameters<typeof editProfile>) => changePostComment(...args, false),
  "posts/comments/withdraw": (...args: Parameters<typeof editProfile>) => changePostComment(...args, true),
  "posts/withdraw": (...args: Parameters<typeof editProfile>) => changePost(...args, "withdraw"),
  "posts/resolve": (...args: Parameters<typeof editProfile>) => changePost(...args, "resolve"),
  "comments/like": setCommentLike,
  "posts/like": (...args: Parameters<typeof editProfile>) => togglePost(...args, "like"),
  "posts/bookmark": (...args: Parameters<typeof editProfile>) => togglePost(...args, "bookmark"),
  "profiles/follow": follow,
  "discovery/visit": recordDiscoveryVisit,
  "discovery/preference": setDiscoveryPreference,
  "papers/bookmark": togglePaperBookmark,
  "papers/like": togglePaperLike,
  "papers/claim": applyClaim,
  "papers/comment": addPaperComment,
  "papers/withdraw-comment": withdrawPaperComment,
  "papers/preferences": paperPreferences,
  "inbox/read": readNotifications,
  "notifications/preferences": setNotificationPreference,
  "groups/create": createGroup,
  "groups/edit": editGroup,
  "groups/join": joinGroup,
  "groups/leave": leaveGroup,
  "groups/invite": invite,
  "groups/members/manage": manageMember,
  "groups/announce": announce,
  "groups/posts": writeGroupPost,
  "groups/chat": sendGroupMessage,
  "groups/chat-settings": changeGroupChat,
  "profiles/connection-privacy": setConnectionPrivacy,
  "groups/comments": writeGroupComment,
  "messages/send": sendMessage,
  "messages/preferences": setDirectMessagePolicy,
  "messages/conversation": changeDirectConversation,
  "messages/clear": clearDirectConversation,
  "messages/withdraw": withdrawMessage,
  "reports/create": reportContent,
  "cases/appeal": appealAction,
  "staff/reports/decide": decideReport,
  "staff/appeals/decide": decideAppeal,
  "staff/identity-lookup": restrictedLookup,
  "profiles/verify": applyVerification,
  "staff/claims/decide": decideClaim,
  "staff/verifications/decide": decideVerification,
};

export const dynamic = "force-dynamic";

type ActionResult = { id?: string } & Record<string, unknown>;

type Route = { params: Promise<{ resource: string[] }> };

function pagedResponse(request: Request, items: unknown, next: string | null, parameter = "before", total?: number) {
  const headers = new Headers(privateHeaders);
  if (next) {
    const url = new URL(request.url);
    url.searchParams.delete("comment");
    url.searchParams.set(parameter, next);
    headers.set("Link", `<${url.pathname + url.search}>; rel="next"`);
  }
  if (total !== undefined) headers.set("X-Total-Count", String(total));
  return Response.json(items, { headers });
}

export async function GET(request: Request, route: Route) {
  try {
    const { resource } = await route.params;
    if (resource.join("/") === "identity") {
      const actor = await actorFrom(request.headers);
      if (!actor) throw new RequestError(401, "login");
      return Response.json(await ownIdentities(actor), { headers: privateHeaders });
    }
    const query = new URL(request.url).searchParams;
    if (resource.join("/") === "profiles/connection-privacy") {
      const actor = await actorFrom(request.headers);
      if (!actor) throw new RequestError(401, "login");
      return Response.json({ identityId: actor.current.id, revision: actor.revision,
        kind: actor.current.kind, enabled: actor.profile.followListsPrivate }, { headers: privateHeaders });
    }
    if (resource[0] === "profiles" && resource.length === 2) {
      const profile = query.get("preview") === "1" && process.env.ACADEMIC_LOCAL_TEST === "1"
        ? await previewPublicProfile(resource[1], (await actorFrom(request.headers))?.current.id) : await lookupProfile(resource[1]);
      return Response.json(profile, { headers: privateHeaders });
    }
    const key = resource.join("/");
    const before = query.get("before") ?? undefined;
    const anchor = query.get("comment") ?? undefined;
    if (key === "notifications/preferences") {
      const actor = await actorFrom(request.headers);
      if (!actor) throw new RequestError(401, "login");
      return Response.json(notificationPreferences(actor), { headers: privateHeaders });
    }
    if (key === "me/profile") {
      const actor = await actorFrom(request.headers);
      if (!actor) throw new RequestError(401, "login");
      return Response.json(await ownProfileDetails(actor), { headers: privateHeaders });
    }
    if (key === "discovery") {
      const actor = await actorFrom(request.headers);
      const interest = actor ? await discoveryInterest(actor.current.id) : null;
      return Response.json(await discoverySuggestions(interest), { headers: privateHeaders });
    }
    if (key === "messages/search" || key === "me/search") {
      const actor = await actorFrom(request.headers);
      if (!actor) throw new RequestError(401, "login");
      const text = query.get("q")?.trim().slice(0, 128) ?? "";
      const page = query.get("page");
      const contact = query.get("contact");
      const results = key === "messages/search"
        ? contact ? await messages(actor, contact, before) : await searchMyMessages(actor, text, page)
        : await searchMyContent(actor, text, query.get("scope"), page, query.get("kind"));
      return Response.json({ identityId: actor.current.id, revision: actor.revision, results }, { headers: privateHeaders });
    }
    if (key === "search/users") {
      const size = 24;
      const page = Math.min(100, Math.max(1, Number.parseInt(query.get("page") ?? "", 10) || 1));
      const profiles = await searchPublicProfiles(query.get("q")?.trim().slice(0, 128) ?? "", (page - 1) * size, size + 1);
      return Response.json({ items: profiles.slice(0, size), next: profiles.length > size ? page + 1 : null }, { headers: privateHeaders });
    }
    if (key === "search") {
      const result = await searchSite(query.get("q")?.trim().slice(0, 250) ?? "", parseSearchType(query.get("type")), query.get("page"));
      return pagedResponse(request, result.results, result.next ? String(result.next) : null, "page", result.total);
    }
    if (key === "search/suggestions") {
      return Response.json(await searchSuggestions(query.get("q") ?? "", parseSearchType(query.get("type"))), { headers: privateHeaders });
    }
    if (key === "staff/moderation" || key === "cases") {
      const actor = await actorFrom(request.headers);
      if (!actor) throw new RequestError(401, "login");
      const data = key === "cases" ? await caseHistory(actor, {
        report: query.get("report") ?? undefined, restriction: query.get("restriction") ?? undefined,
        reportsBefore: query.get("reportsBefore") ?? undefined, restrictionsBefore: query.get("restrictionsBefore") ?? undefined,
      }) : await moderationQueue(actor);
      return Response.json(data, { headers: privateHeaders });
    }
    if (["inbox", "inbox/invitations", "account/security"].includes(resource.join("/")) || resource[0] === "messages") {
      const actor = await actorFrom(request.headers);
      if (!actor) throw new RequestError(401, "login");
      const key = resource.join("/");
      if (key === "messages/preferences") return Response.json(directMessagePreferences(actor), { headers: privateHeaders });
      const preview = query.get("preview") === "1";
      const envelope = { identityId: actor.current.id, revision: actor.revision };
      if (key === "messages") {
        const page = await conversations(actor, before);
        if (preview) return Response.json({ ...envelope, ...page }, { headers: privateHeaders });
        return pagedResponse(request, page.items, page.next);
      }
      if (resource.length === 3 && resource[0] === "messages" && (resource[2] === "settings" || resource[2] === "matches")) {
        const result = resource[2] === "settings" ? await directConversationSettings(actor,resource[1])
          : await searchDirectConversation(actor,resource[1],query.get("q")?.trim().slice(0,128) ?? "", before, query.get("incoming") === "1");
        return Response.json({ ...envelope, ...result }, { headers: privateHeaders });
      }
      const content = key === "inbox" ? await inbox(actor, before)
        : key === "inbox/invitations" ? await invitations(actor)
        : key === "account/security" ? await accountSecurity(actor)
        : resource.length === 2 ? await messages(actor, resource[1], before) : missing();
      return Response.json(preview && resource[0] === "messages" ? { ...envelope, ...content } : content, { headers: privateHeaders });
    }
    if (resource[0] === "groups") {
      const actor = await actorFrom(request.headers);
      if (resource.length === 3 && resource[2] === "chat") {
        if (!actor) throw new RequestError(401, "login");
        const chat = await groupChat(resource[1], actor, before, query.get("q")?.trim().slice(0, 128) ?? "");
        return Response.json({ identityId: actor.current.id, revision: actor.revision, ...chat }, { headers: privateHeaders });
      }
      if (resource.length === 1) {
        const page = await groupDirectory(actor, query.get("mine") === "1", before, query.get("q")?.trim().slice(0, 100) ?? "", query.get("preview") === "1");
        if (query.get("preview") === "1") {
          if (!actor) throw new RequestError(401, "login");
          return Response.json({ identityId: actor.current.id, revision: actor.revision, ...page }, { headers: privateHeaders });
        }
        return pagedResponse(request, page.items, page.next);
      }
      if (resource.length === 2) {
        const membersView = query.get("members");
        const group = await groupPage(resource[1], actor, {
          postsBefore: before, membersBefore: query.get("membersBefore") ?? undefined,
          membersView: membersView === "pending" || membersView === "active" ? membersView : undefined,
        });
        if (query.get("preview") === "1") {
          if (!actor) throw new RequestError(401, "login");
          return Response.json({ identityId: actor.current.id, revision: actor.revision, ...group }, { headers: privateHeaders });
        }
        return Response.json(group, { headers: privateHeaders });
      }
      if (resource.length === 4 && resource[2] === "posts") return Response.json(await groupPostPage(resource[1], resource[3], actor, before, anchor), { headers: privateHeaders });
    }
    if (resource[0] === "papers" && resource.length === 3 && resource[2] === "discussion") {
      await getPaper(resource[1]);
      const actor = await actorFrom(request.headers);
      const result = await discussion(resource[1], query.get("sort") ?? undefined, anchor, before, actor?.current.id);
      return pagedResponse(request, result.comments, result.next);
    }
    if (resource.join("/") === "staff/verification" || resource.join("/") === "identity/verifications" ||
        (resource[0] === "papers" && resource.length === 3 && resource[2] === "claim")) {
      const actor = await actorFrom(request.headers);
      if (!actor) throw new RequestError(401, "login");
      const data = resource[0] === "staff" ? await reviewQueue(actor, {
        status: parseReviewState(query.get("status")), claimsBefore: query.get("claimsBefore") ?? undefined,
        verificationsBefore: query.get("verificationsBefore") ?? undefined,
      }) :
        resource[0] === "identity" ? await myVerifications(actor) : await myClaim(resource[1], actor);
      return Response.json(data, { headers: privateHeaders });
    }
    if (resource[0] === "profiles" && resource.length === 3 && resource[2] === "cover") {
      return new Response(await publicProfileCover(resource[1]), { headers: {
        ...privateHeaders, "Content-Type": "image/webp", "Content-Security-Policy": "default-src 'none'",
      } });
    }
    if (resource[0] === "profiles" && resource.length === 3 && resource[2] === "content") {
      const profile = await lookupProfile(resource[1]);
      const viewer = (await actorFrom(request.headers))?.current.id;
      const text = query.get("q")?.trim().slice(0, 128) ?? "";
      if (query.get("kind") === "paper") {
        const result = profile.kind === "ACADEMIC" ? await verifiedPapers(profile.id, query.get("page") ?? undefined, 20, text) : { items: [], next: null };
        const state = viewer ? await paperInteractionState(viewer, result.items.map(item => item.id)) : null;
        return Response.json({ items: result.items.map(item => ({ ...item,
          liked: state?.liked.has(item.id) ?? false, saved: state?.saved.has(item.id) ?? false,
        })), next: result.next }, { headers: privateHeaders });
      }
      const page = pageNumber(query.get("page"), 20);
      const result = await feedPage({ tab: "latest", authorId: profile.id, query: text, skip: (page - 1) * 20 });
      const state = viewer ? await postInteractionState(viewer, result.items.map(item => item.id)) : null;
      return Response.json({ items: result.items.map(item => ({ ...item,
        liked: state?.liked.has(item.id) ?? false, saved: state?.saved.has(item.id) ?? false,
      })), next: result.next ? page + 1 : null }, { headers: privateHeaders });
    }
    if (resource[0] === "profiles" && resource.length === 3 && resource[2] === "papers") {
      const profile = await lookupProfile(resource[1]);
      if (profile.kind !== "ACADEMIC") return Response.json([], { headers: privateHeaders });
      const result = await verifiedPapers(profile.id, query.get("page") ?? undefined);
      return pagedResponse(request, result.items, result.next ? String(result.next) : null, "page");
    }
    if (resource[0] === "papers") {
      if (resource.length === 1) {
        if (query.get("tab") === "saved") {
          const actor = await actorFrom(request.headers);
          const bookmarks = await savedPapers(actor?.current.id, before);
          return pagedResponse(request, bookmarks.items, bookmarks.next);
        }
        const result = await paperLibrary(query.get("q")?.trim().slice(0, 250) ?? "", query.get("page"));
        return pagedResponse(request, result.items, result.next ? String(result.next) : null, "page");
      }
      if (resource.length === 2) {
        const viewer = query.get("preview") === "1" ? (await actorFrom(request.headers))?.current.id : undefined;
        return Response.json(await getPaper(resource[1],viewer), { headers: privateHeaders });
      }
    }
    if (resource[0] === "posts") {
      const actor = await actorFrom(request.headers);
      if (resource.length === 1) {
        const author = query.get("author") ?? undefined;
        if (author && !/^[a-f\d-]{36}$/i.test(author)) missing();
        const result = await feedPage({
          identityId: actor?.current.id, tab: query.get("tab") ?? "recommended", topic: query.get("topic") ?? undefined, authorId: author, before,
        });
        return pagedResponse(request, result.items, result.next);
      }
      if (resource.length === 2) return Response.json(await getPost(resource[1], actor?.current.id, before, anchor), { headers: privateHeaders });
    }
    if (resource[0] === "profiles" && resource.length === 3 && resource[2] === "social") {
      const profile = await lookupProfile(resource[1]);
      const actor = await actorFrom(request.headers);
      const type = query.get("type");
      if (type === "followers" || type === "following") {
        const page = await socialPage(profile.id, type, before, actor?.current.id);
        if (!page.canView) throw new RequestError(403, "forbidden");
        if (query.get("preview") === "1") {
          if (!actor) throw new RequestError(401, "login");
          return Response.json({ identityId: actor.current.id, revision: actor.revision, ...page }, { headers: privateHeaders });
        }
        return pagedResponse(request, page.items, page.next);
      }
      return Response.json(await socialGraph(profile.id, actor?.current.id), { headers: privateHeaders });
    }
    if (resource.length === 1 && resource[0] === "topics") return Response.json(await topics(), { headers: privateHeaders });
    if (resource[0] === "media" && resource.length === 2) {
      return new Response(await getImage(resource[1]), { headers: {
        ...privateHeaders, "Content-Type": "image/webp", "Content-Security-Policy": "default-src 'none'",
      } });
    }
    missing();
  } catch (error) {
    return failure(error);
  }
}

export async function POST(request: Request, route: Route) {
  let back: URL | null = null;
  const json = request.headers.get("accept") === "application/json";
  try {
    const { resource } = await route.params;
    const command = resource.join("/");
    const data = await requestData(request, { multipart: ["posts/save","profiles/edit","posts/comment","papers/comment"].includes(command) });
    if (command === "posts/comment" || command === "papers/comment") data.ipRegion = commentRegion(request.headers);
    back = returnLocation(data.returnTo);
    let result: ActionResult;
    if (command === "identity/switch") result = await switchIdentity(request.headers, data);
    else if (command === "papers/import") {
      await withActor(request.headers, data, async (tx, actor) => {
        requirePublished(actor);
        await enforceWriteLimit(tx, actor.accountId, command);
      });
      const prepared = await prepareImport(data);
      result = await withActor(request.headers, data, (tx) => importPaper(tx, prepared));
    }
    else if (Object.hasOwn(actions, command)) {
      result = await withActor<ActionResult>(request.headers, data, async (tx, actor) => {
        await enforceWriteLimit(tx, actor.accountId, command);
        return actions[command as keyof typeof actions](tx, actor, data);
      });
    }
    else missing();
    if (command === "papers/comment") after(async () => { await backgroundDelivery(); });
    if (back) {
      if (command === "posts/save" && result.id) back = new URL(`/posts/${result.id}`, back);
      if (command === "papers/import" && result.id) back = new URL(`/papers/${result.id}`, back);
      if ((command === "groups/create" || command === "groups/join") && result.id) back = new URL(`/groups/${result.id}`, back);
      if (["papers/comment", "posts/comment", "groups/comments"].includes(command) && result.id) {
        back.searchParams.set("comment", result.id);
        back.hash = `comment-${result.id}`;
      }
      back.searchParams.set("notice", command === "reports/create" ? "reported" : "saved");
      if (json) return Response.json({ location: back.toString() }, { headers: privateHeaders });
      return new Response(null, { status: 303, headers: { ...privateHeaders, Location: back.toString() } });
    }
    return Response.json(result, { headers: privateHeaders });
  } catch (error) {
    return failure(error, json ? null : back);
  }
}
