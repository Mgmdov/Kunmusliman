export async function owner(header, env=process.env, lookup=fetch){
 try {
  if(!env.PRAYER_PUSH_OWNER_UID||!env.PRAYER_PUSH_FIREBASE_KEY||!env.PRAYER_PUSH_FIREBASE_PROJECT)return false;
  const token=/^Bearer ([\w.-]{60,4096})$/.exec(header??'')?.[1];
  if(!token)return false;
  const parts=token.split('.');if(parts.length!==3)return false;
  const claims=JSON.parse(Buffer.from(parts[1],'base64url'));
  if(claims.aud!==env.PRAYER_PUSH_FIREBASE_PROJECT||claims.iss!=='https://securetoken.google.com/'+env.PRAYER_PUSH_FIREBASE_PROJECT||
     claims.sub!==env.PRAYER_PUSH_OWNER_UID||claims.firebase?.sign_in_provider==='anonymous')return false;
  const url=new URL('https://identitytoolkit.googleapis.com/v1/accounts:lookup');url.searchParams.set('key',env.PRAYER_PUSH_FIREBASE_KEY);
  const r=await lookup(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}),redirect:'error',signal:AbortSignal.timeout(6000)});
  if(!r.ok)return false;
  const users=(await r.json()).users;
  return Array.isArray(users)&&users.length===1&&users[0].localId===env.PRAYER_PUSH_OWNER_UID&&users[0].disabled!==true;
 }catch{return false;}
}
