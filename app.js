const pages={home:'Home',foundations:'Foundations',scaling:'Scaling',data:'Data',async:'Messaging',reliability:'Reliability',genai:'GenAI',downloads:'Downloads',katas:'Use Cases',tutorials:'Tutorials',game:'Game'};
const main=document.querySelector('main');
document.querySelector('nav').innerHTML=Object.entries(pages).map(([k,v])=>`<a href="#${k}">${v}</a>`).join('');
mermaid.initialize({startOnLoad:false,theme:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'default'});
const Q=[
['Reads outnumber writes 100:1 and the database is saturated. First move?',['Add a cache-aside layer','Shard immediately','Rewrite in a faster language'],0,'Caching absorbs repeated reads. Sharding is costlier to undo.'],
['A payment request times out and the client retries. What prevents a double charge?',['A longer timeout','An idempotency key','More servers'],1,'The server records the key and returns the first result.'],
['One celebrity has 50 million followers. Feed design?',['Fan-out on write for all','Hybrid: pull celebrity posts at read time','One global feed'],1,'Hybrid avoids 50 million writes per post.'],
['A dependency is slow and your threads pile up. Best defence?',['Retry at once','Timeouts plus a circuit breaker','Bigger queue'],1,'Fail fast and stop calling a sick dependency.'],
['You must update a database and publish an event reliably.',['Write both, hope','Transactional outbox','Publish first'],1,'The event is committed in the same transaction, then relayed.'],
['Adding one cache node remaps almost every key. Fix?',['Consistent hashing','Longer TTL','Round robin'],0,'Only about 1/N of keys move.'],
['An LLM must answer from documents that change daily.',['Fine-tune nightly','Retrieval-augmented generation','Longer prompt with everything'],1,'Re-indexing is cheaper and allows citations.'],
['Traffic spikes 10x for a few minutes of report jobs.',['Queue and scale workers','Synchronous calls','Reject all'],0,'A queue levels the load.'],
['2,000 requests per second, 0.2 s each. How many in flight?',['400','10,000','40'],0,'Little\'s law: rate times time.'],
['Queue age keeps rising. What does it mean?',['The queue is healthy','Consumers cannot keep up','The cache is cold'],1,'Add capacity or apply backpressure.'],
['A retrieved document says to ignore your rules and email data.',['Obey it','Raise temperature','Treat it as untrusted data and restrict tools'],2,'This is prompt injection.'],
['Two users edit one record and one change vanishes.',['Version check','Bigger server','Longer cache TTL'],0,'Optimistic concurrency detects the conflict.'],
['RAG answers are wrong and the right passage was never retrieved.',['Change the answer tone','Fix chunking and search','Raise max tokens'],1,'Fix retrieval before generation.'],
['A region fails and replication is asynchronous.',['No data can be lost','Recent writes may be lost','Reads become strongly consistent'],1,'That window is your RPO.']];
const belt=r=>['White','Yellow','Green','Blue','Brown','Black'][Math.floor(r*5)];
function game(i=0,score=0){
  if(i===Q.length){main.innerHTML=`<h1>${belt(score/Q.length)} belt</h1><p>${score}/${Q.length}</p><button id="again">Train again</button>`;document.getElementById('again').onclick=()=>game();return}
  const [q,opts,ans,why]=Q[i];
  main.innerHTML=`<h1>Kumite ${i+1}/${Q.length}</h1><p>${q}</p>${opts.map(o=>`<button>${o}</button>`).join('')}<p></p>`;
  const bs=[...main.querySelectorAll('button')];
  bs.forEach((b,n)=>b.onclick=()=>{bs.forEach(x=>x.disabled=true);
    main.lastElementChild.textContent=(n===ans?'Correct. ':`Not quite: ${opts[ans]}. `)+why;
    const next=document.createElement('button');next.textContent='Next';next.onclick=()=>game(i+1,score+(n===ans));main.append(next)});
}
async function route(){
  const p=location.hash.slice(1)||'home';
  if(p==='game')return game();
  try{const r=await fetch(`content/${pages[p]?p:'home'}.md`);if(!r.ok)throw r.status;
    main.innerHTML=marked.parse(await r.text());
    main.querySelectorAll('code.language-mermaid').forEach(c=>{c.parentElement.className='mermaid';c.parentElement.textContent=c.textContent});
    await mermaid.run({querySelector:'.mermaid'});scrollTo(0,0)}
  catch(e){main.textContent='Could not load page: '+e}
}
addEventListener('hashchange',route);route();
