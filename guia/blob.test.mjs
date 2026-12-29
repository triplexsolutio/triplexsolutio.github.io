import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reserveBlob} from './blob.mjs';

function memory(){
  let file=null;
  return {
    async get(path,opts){
      assert.equal(opts.access,'private');
      assert.equal(opts.useCache,false);
      return file && {blob:{etag:file.etag},stream:new Response(file.data).body};
    },
    async put(path,data,opts){
      assert.equal(opts.access,'private');
      assert.equal(opts.ttlDays,2);
      assert.deepEqual(Object.keys(JSON.parse(data)).sort(),['attempt','expires','state']);
      assert.doesNotMatch(data,/@example\.invalid/);
      assert.match(path,/^guide\/v1\/[a-f0-9]{64}\.json$/);
      if (file && (!opts.allowOverwrite || opts.ifMatch!==file.etag)) throw Error('conflict');
      file={data,etag:crypto.randomUUID()};
      return {etag:file.etag};
    },
    async del(path,opts){
      if(file?.etag!==opts.ifMatch) throw Error('conflict');
      file=null;
    }
  };
}
async function check(store){
  const email=crypto.randomUUID()+'@example.invalid';
  let time=Date.now();
  const reserve=()=>reserveBlob(email,()=>time,store);
  const batch=await Promise.all([reserve(),reserve(),reserve()]);
  const wins=batch.filter(x=>x.state==='reserved');
  assert.equal(wins.length,1);
  const first=wins[0];
  time+=91000;
  const second=await reserve();
  assert.equal(second.state,'reserved');
  await assert.rejects(first.dispatch());
  await assert.rejects(first.release());
  await second.dispatch();
  assert.equal((await reserve()).state,'sending');
  time+=5000;
  await second.confirm();
  time+=86399999;
  assert.equal((await reserve()).state,'sent');
  time++;
  const next=await reserve();
  assert.equal(next.state,'reserved');
  await next.release();
}
test('private delivery records survive races, stale attempts and retries',()=>check(memory()));
if(process.env.TEST_GUIDE_STORE==='live') test('Vercel Blob integration',()=>check());
