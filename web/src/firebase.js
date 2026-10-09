import {initializeApp,getApps} from 'firebase/app';
import {getAuth,onAuthStateChanged,GoogleAuthProvider,signInWithPopup,signInWithEmailAndPassword,createUserWithEmailAndPassword,sendPasswordResetEmail,sendEmailVerification,signOut} from 'firebase/auth';
import {getFirestore,collection,doc,getDoc,getDocs,setDoc,deleteDoc,query,where,orderBy,limit} from 'firebase/firestore';
import {initializeAppCheck,ReCaptchaV3Provider} from 'firebase/app-check';
const env=import.meta.env;
const config={apiKey:env.VITE_FIREBASE_API_KEY,authDomain:env.VITE_FIREBASE_AUTH_DOMAIN,projectId:env.VITE_FIREBASE_PROJECT_ID,appId:env.VITE_FIREBASE_APP_ID};
export const configured=Object.values(config).every(Boolean);
let auth,db;
if(configured){const app=getApps()[0]||initializeApp(config);if(env.VITE_APPCHECK_RECAPTCHA_SITE_KEY) initializeAppCheck(app,{provider:new ReCaptchaV3Provider(env.VITE_APPCHECK_RECAPTCHA_SITE_KEY),isTokenAutoRefreshEnabled:true});auth=getAuth(app);auth.languageCode='pl';db=getFirestore(app);}
function requireUser(){if(!auth?.currentUser)throw Error('Zaloguj się najpierw.');return auth.currentUser;}
function requireAuth(){if(!auth)throw Error('Brak konfiguracji Firebase.');return auth;}
export function watchUser(callback){if(!auth){queueMicrotask(()=>callback(null));return ()=>{};}return onAuthStateChanged(auth,callback);}
export function loginGoogle(){const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});return signInWithPopup(requireAuth(),provider);}
export function loginEmail(email,password){return signInWithEmailAndPassword(requireAuth(),email,password);}
export async function registerEmail(email,password){const result=await createUserWithEmailAndPassword(requireAuth(),email,password);await sendEmailVerification(result.user);return result;}
export function resetPassword(email){return sendPasswordResetEmail(requireAuth(),email);}
export function logout(){return signOut(requireAuth());}
export async function listStudents(){const user=requireUser();const snap=await getDocs(query(collection(db,'students'),where('ownerUserId','==',user.uid)));return snap.docs.map(d=>d.data()).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));}
export async function saveStudent(displayName,existing=null){
 const user=requireUser(),name=String(displayName).trim();if(!name||name.length>80)throw Error('Pseudonim musi mieć od 1 do 80 znaków.');
 const studentId=existing?.studentId||crypto.randomUUID(),now=new Date().toISOString();
 if(existing&&existing.ownerUserId!==user.uid)throw Error('Nieprawidłowy właściciel profilu.');
 const data={schemaVersion:'1.0',studentId,ownerUserId:user.uid,displayName:name,createdAt:existing?.createdAt||now,updatedAt:now};
 await setDoc(doc(db,'students',studentId),data);return data;
}
export async function loadHistory(){const user=requireUser();const snap=await getDocs(query(collection(db,'attempts'),where('ownerUserId','==',user.uid),orderBy('payload.completedAt','desc'),limit(500)));return snap.docs.map(d=>d.data().payload);}
export async function saveAttempt(payload,expectedUid){
 const user=requireUser();if(user.uid!==expectedUid)throw Error('Konto zostało zmienione. Zapis wstrzymano.');
 if(!payload?.isDemoOffline||payload.rankingEligible!==false)throw Error('Przeglądarka nie może publikować wyników rankingowych.');
 const student=await getDoc(doc(db,'students',payload.studentId));
 if(!student.exists()||student.data().ownerUserId!==user.uid)throw Error('Profil nie należy do tego konta.');
 if(auth.currentUser?.uid!==expectedUid)throw Error('Konto zostało zmienione.');
 await setDoc(doc(db,'attempts',payload.attemptId),{ownerUserId:user.uid,payload});
}
export async function removeAttempt(attemptId){const user=requireUser();const ref=doc(db,'attempts',attemptId),snap=await getDoc(ref);if(!snap.exists())return;if(snap.data().ownerUserId!==user.uid)throw Error('Brak dostępu.');await deleteDoc(ref);}
export async function loadRankings(key){
 requireUser();
 const filters=[where('rankingEligible','==',true),where('isDemoOffline','==',false)];
 for(const k of ['contestId','editionId','grade','category','stage','mode','scoringModel','profileVersion']){if(!(k in key))throw Error('Niepełny klucz rankingu.');filters.push(where('rankingKey.'+k,'==',key[k]));}
 const snap=await getDocs(query(collection(db,'rankings'),...filters,orderBy('percentage','desc'),limit(50)));return snap.docs.map(d=>d.data());
}
export async function loadProfiles(){if(!db)return {items:[],state:'unconfigured'};try{const snapshot=await getDocs(query(collection(db,'reference_library_v1'),limit(300)));return {items:snapshot.docs.map(d=>d.data()).filter(p=>p.schemaVersion===1&&p.isConfirmed===true&&/^[a-fA-F0-9]{64}$/.test(p.contentHash||'')),state:'ready'};}catch{return {items:[],state:'error'};}}
export function friendlyError(error){
 const messages={'auth/operation-not-allowed':'W Firebase trzeba włączyć wybraną metodę logowania.','auth/unauthorized-domain':'Dodaj domenę tej strony do dozwolonych domen w Firebase Authentication.','auth/popup-blocked':'Przeglądarka blokuje okno logowania Google. Zezwól na wyskakujące okna lub użyj e-maila.','auth/popup-closed-by-user':'Okno logowania zostało zamknięte.','auth/invalid-credential':'Nieprawidłowy e-mail lub hasło.','auth/email-already-in-use':'Ten adres ma już konto. Zaloguj się lub zresetuj hasło.','auth/weak-password':'Hasło nie spełnia wymagań Firebase.','permission-denied':'Brak dostępu do bazy. Sprawdź wdrożenie reguł Firestore i App Check.','failed-precondition':'Baza wymaga konfiguracji lub indeksu. Wdróż firestore.indexes.json.','auth/network-request-failed':'Brak połączenia. Spróbuj ponownie.'};
 return messages[error?.code]||(!error?.code&&error?.message)||'Operacja nie powiodła się. Spróbuj ponownie. Dane lokalne zostały zachowane.';
}
