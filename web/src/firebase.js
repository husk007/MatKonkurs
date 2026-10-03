import {initializeApp} from 'firebase/app';
import {getFirestore,collection,getDocs,limit,query} from 'firebase/firestore';
import {initializeAppCheck,ReCaptchaV3Provider} from 'firebase/app-check';
const config={apiKey:import.meta.env.VITE_FIREBASE_API_KEY,authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID,appId:import.meta.env.VITE_FIREBASE_APP_ID};
export const configured=Object.values(config).every(Boolean);
let db;
if(configured){const app=initializeApp(config);if(import.meta.env.VITE_APPCHECK_RECAPTCHA_SITE_KEY) initializeAppCheck(app,{provider:new ReCaptchaV3Provider(import.meta.env.VITE_APPCHECK_RECAPTCHA_SITE_KEY),isTokenAutoRefreshEnabled:true});db=getFirestore(app);}
export async function loadProfiles(){
  if(!db)return {items:[],state:'unconfigured'};
  try{
    const snapshot=await getDocs(query(collection(db,'reference_library_v1'),limit(300)));
    const items=snapshot.docs.map(d=>d.data()).filter(p=>p.schemaVersion===1&&p.isConfirmed===true&&/^[a-fA-F0-9]{64}$/.test(p.contentHash||'')&&['kangur','alfik','leon','puchacz','omj','olimpus'].includes(p.contestId));
    return {items,state:'ready'};
  }catch(e){return {items:[],state:'error'};}
}
