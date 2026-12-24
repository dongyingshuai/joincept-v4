import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { json, mutate, selectIdentity, setProfile, signup, withTestDatabase } from "./http.mjs";

test("comment likes persist for each target, guard visibility and deduplicate identities", async () => {
  const writer = (await signup()).cookie;
  const reader = (await signup()).cookie;
  const author = await setProfile(writer, "COMMUNITY", "记录员");
  await setProfile(reader, "ACADEMIC", "方法读者");
  let current = await setProfile(reader, "COMMUNITY", "样方读者");
  const post = await mutate("posts/save", writer, author, { title:"观测方法讨论", topic:"观测", kind:"NOTE", body:"记录样方位置" });
  const paper = await mutate("papers/import", writer, author, { doi:"10.55555/academic-test-design" });
  for (const [kind,target] of [["post",post],["paper",paper]]) {
    const collection = kind + "s";
    const {id} = await mutate(collection + "/comment", writer, author, { id:target.id, body:"请说明记录间隔", category:"METHOD", requestKey:randomUUID() });
    const received = () => withTestDatabase(async client => (await client.query(
      'SELECT "postId","paperId","parentId","createdAt" FROM "ReceivedContentLike" WHERE "recipientId"=$1 AND "commentId"=$2',
      [author.current.id,id],
    )).rows);
    const change = active => mutate("comments/like", reader, current, { id,kind,active });
    assert.equal((await mutate("comments/like",writer,author,{id,kind,active:true})).likeCount,0);
    assert.deepEqual(await change(true),{id,likeCount:1,active:true});
    assert.deepEqual(await change(true),{id,likeCount:1,active:true});
    const entries = await received();
    assert.equal(entries.length,1);
    assert.equal(entries[0][kind + "Id"],target.id);
    assert.ok(entries[0].createdAt);
    const path = "/api/v1/" + collection + "/" + target.id + (kind === "paper" ? "/discussion" : "") + "?comment=" + id;
    const result = await json(path,{cookie:reader});
    assert.equal((result.comments || result).find(c=>c.id === id).liked,true);
    current = await selectIdentity(reader,"ACADEMIC");
    assert.deepEqual(await change(true),{id,likeCount:1,active:false});
    current = await selectIdentity(reader,"COMMUNITY");
    assert.deepEqual(await change(false),{id,likeCount:0,active:false});
    assert.deepEqual(await received(),[]);
    await change(true);
    await mutate(kind === "paper" ? "papers/withdraw-comment" : "posts/comments/withdraw",writer,author,{id});
    assert.deepEqual(await received(),[]);
    await mutate("comments/like",reader,current,{id,kind,active:true},404);
  }
});
