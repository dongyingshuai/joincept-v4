import Link from "next/link";
import { ArrowUpRight, BookOpen, Hash, PenLine, UserRound } from "lucide-react";
import { ActionForm, Notice } from "@/components/action-form";
import { Pager } from "@/components/pager";
import { PostList } from "@/components/posts";
import { viewer } from "@/server/actor";
import { feedPage, postInteractionState, topics } from "@/server/community";
import { discoveryInterest, discoverySuggestions } from "@/server/discovery";
import { locale } from "@/server/locale";
import { cursorPosition } from "@/server/pagination";

const tabs = [["recommended", "推荐"], ["following", "关注"], ["latest", "最新"]] as const;

export default async function Home({ searchParams }: { searchParams: Promise<{ tab?: string; topic?: string; notice?: string; before?: string }> }) {
  const [{ t }, actor, params] = await Promise.all([locale(), viewer(), searchParams]);
  const tab = tabs.find(([key]) => key === params.tab)?.[0] ?? "recommended";
  const topic = typeof params.topic === "string" ? params.topic.slice(0, 32) : undefined;
  const before = cursorPosition(params.before) ? params.before : undefined;
  const interest = tab === "recommended" && actor ? await discoveryInterest(actor.current.id) : null;
  const [page, tags, suggestions] = await Promise.all([
    feedPage({ tab, topic, identityId: actor?.current.id, before, interest }),
    topics(),
    discoverySuggestions(!before && !topic ? interest : null),
  ]);
  const recommendedTopics = new Map(suggestions.topics.map(({ name }, index) => [name, index]));
  const orderedTags = [...tags].sort((a, b) =>
    (recommendedTopics.get(a.name) ?? Infinity) - (recommendedTopics.get(b.name) ?? Infinity));
  const knownTopics = new Set(orderedTags.map(({ name }) => name));
  const startingTopics = [...suggestions.topics.filter(({ name }) => !knownTopics.has(name)).map(tag => ({ ...tag, count: null })), ...orderedTags];
  const pageIds = new Set(page.items.map(({ id }) => id));
  const suggestedPosts = suggestions.posts.filter(({ id }) => !pageIds.has(id)).slice(0,3);
  const showSuggestions = suggestedPosts.length > 0 || suggestions.papers.length > 0 || suggestions.people.length > 0;
  const topicHref = (name: string) => `/?tab=${tab}&topic=${encodeURIComponent(name)}`;
  const base = topic ? topicHref(topic) : `/?tab=${tab}`;
  const topicOrder = topic ? [...startingTopics.filter(({ name }) => name === topic), ...startingTopics.filter(({ name }) => name !== topic)] : startingTopics;
  const needsProfile = !!actor && !actor.current.name;
  const composeHref = needsProfile ? "/settings/identities" : actor ? "/posts/new" : "/login";
  const relatedPaper = page.items.find((post) => post.paper)?.paper;
  const interaction = actor?.current.name && page.items.length
    ? { actor, back: before ? base + "&before=" + encodeURIComponent(before) : base, state: await postInteractionState(actor.current.id, page.items.map(({ id }) => id)) }
    : undefined;

  return <div className="feed-layout home-feed">
    <section className="feed-stream stack" aria-labelledby="feed-title">
      <header className="row wrap section-heading feed-heading">
        <h1 id="feed-title">{t("科研社区")}</h1>
        <Link className="button" href={composeHref}><PenLine size={17} aria-hidden="true" />{t(needsProfile ? "设置公开资料" : "发布动态")}</Link>
      </header>
      <nav aria-label={t("信息流")} className="tabs feed-tabs">
        {tabs.map(([key, label]) => <Link key={key} aria-current={tab === key ? "page" : undefined} href={`/?tab=${key}${topic ? `&topic=${encodeURIComponent(topic)}` : ""}`}>{t(label)}</Link>)}
      </nav>
      {topicOrder.length > 0 && <nav className="feed-topics-mobile" aria-label={t("研究话题")}>
        {topicOrder.map(({ name }) => <Link key={name} aria-current={topic === name ? "page" : undefined} href={topicHref(name)}><Hash size={14} aria-hidden="true" />{name}</Link>)}
      </nav>}
      {topic && <div className="row filter-line"><span className="tag">{topic}</span><Link href={`/?tab=${tab}`}>{t("清除筛选")}</Link></div>}
      <Notice code={params.notice} />
      {actor && interest && <details className="discovery-preference">
        <summary>{t("推荐偏好")}</summary>
        <ActionForm actor={actor} command="discovery/preference" back={base}>
          <p>{t(interest.enabled ? "推荐会参考当前身份的浏览、收藏、点赞和关注。" : "当前按时间显示动态。")}</p>
          <button className="secondary" name="active" value={String(!interest.enabled)}>
            {t(interest.enabled ? "关闭个性化推荐" : "开启个性化推荐")}
          </button>
        </ActionForm>
      </details>}
      <PostList items={showSuggestions ? page.items.slice(0,4) : page.items} display="feed" topicTab={tab} interaction={interaction}
        empty={tab === "following" && !actor ? "登录后可以查看关注的动态。" : "这里还没有动态。"}
        action={tab === "following" ? (actor ? { href: "/search?type=academics", label: "搜索学者" } : { href: "/login", label: "登录账号" }) : undefined} />
      {showSuggestions && <div className="discovery-suggestions">
        {suggestedPosts.length > 0 && <section className="feed-context">
          <h2>{t("可能感兴趣的动态")}</h2>
          {suggestedPosts.map(post => <Link key={post.id} href={`/posts/${post.id}`} className="feed-paper-link">
            <Hash size={16} aria-hidden="true" /><span>{post.title}</span>
          </Link>)}
        </section>}
        {suggestions.papers.length > 0 && <section className="feed-context">
          <h2>{t("可能感兴趣的论文")}</h2>
          {suggestions.papers.map(paper => <Link key={paper.id} href={`/papers/${paper.id}`} className="feed-paper-link">
            <BookOpen size={16} aria-hidden="true" /><span>{paper.title}</span>
          </Link>)}
        </section>}
        {suggestions.people.length > 0 && <section className="feed-context">
          <h2>{t("可能感兴趣的用户")}</h2>
          {suggestions.people.map(person => <Link key={person.id} href={`/profiles/${person.id}`} className="feed-paper-link">
            <UserRound size={16} aria-hidden="true" /><span>{person.name}</span>
          </Link>)}
        </section>}
      </div>}
      {showSuggestions && page.items.length > 4 &&
        <PostList items={page.items.slice(4)} display="feed" topicTab={tab} interaction={interaction} empty="这里还没有动态。" />}
      <Pager base={base} cursor={before} more={page.next} label="较早的动态" />
    </section>
    {(topicOrder.length > 0 || relatedPaper) && <aside className="feed-aside stack">
      {topicOrder.length > 0 && <nav className="feed-context" aria-label={t("研究话题")}>
        <h2>{t("研究话题")}</h2>
        {topicOrder.map(({ name, ...tag }) => <Link key={name} href={topicHref(name)} className="topic-link" aria-current={topic === name ? "page" : undefined}><Hash size={16} aria-hidden="true" /><span>{name}</span>{tag.count !== null && <small className="muted">{tag.count}</small>}</Link>)}
      </nav>}
      {relatedPaper && <section className="feed-context">
        <h2>{t("动态关联论文")}</h2>
        <Link href={`/papers/${relatedPaper.id}`} className="feed-paper-link"><BookOpen size={18} aria-hidden="true" /><span>{relatedPaper.title}</span><ArrowUpRight size={15} aria-hidden="true" /></Link>
      </section>}
    </aside>}
  </div>;
}
