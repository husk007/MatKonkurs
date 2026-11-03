// WP-09: non-deleting operator-only ownership coverage preflight. Not a callable.
const VERSION='1.0',LIMIT=100;
const SCOPES=Object.freeze([
 ['students','ownerUserId'],['attempts','ownerUserId'],['skillStats','ownerUserId'],
 ['tests','ownerUserId'],['privateAnswerKeys','ownerUserId'],
 ['generationJobs','ownerUid'],['generationQuotaHours','ownerUid'],
 ['attemptsV2','ownerUserId']
]);
const ROOTS=new Set(['users','students','attempts','skillStats','tests',
 'privateAnswerKeys','generationJobs','generationQuotaHours','accountDeletionJobs',
 'contestProfiles','referenceProfiles','sourceMetadata','rankings','reference_library_v1']);
const validId=x=>typeof x==='string'&&x.length>0&&x.length<=128&&
 x!=='.'&&x!=='..'&&!x.includes('/');
const refuse=()=>{throw new Error('Account ownership audit refused');};
function validPath(name,path) {
 if(typeof path!=='string'||path.length>1500)return false;
 const parts=path.split('/');
 if(!parts.every(validId))return false;
 return name==='attemptsV2' ? parts.length>=4&&parts.length%2===0&&
   parts.at(-2)==='attemptsV2' : parts.length===2&&parts[0]===name;
}
export function createAccountDeletionCoverageAudit({db}={}) {
 if(!db||typeof db.collection!=='function'||typeof db.collectionGroup!=='function'||
    typeof db.listCollections!=='function')throw new TypeError('Admin Firestore required');
 return async function audit({ownerUid,operationId,manualApprovalId,
   operatorApproved=false}={}) {
   if(![ownerUid,operationId,manualApprovalId].every(validId)||
     operatorApproved!==true)refuse();
   const marker=await db.collection('accountDeletionJobs').doc(ownerUid).get();
   const job=marker?.exists===true?marker.data():null;
   if(job?.schemaVersion!==VERSION||job.ownerUid!==ownerUid||
      job.operationId!==operationId||job.manualApprovalId!==manualApprovalId||
      job.state!=='fenced'||job.checkpoint?.phase!=='inventory-review'||
      job.checkpoint?.inventoryComplete!==false)refuse();
   const rootCollections=await db.listCollections();
   if(!Array.isArray(rootCollections))refuse();
   const seenRoots=new Set();
   let unknownRootCollections=0;
   for(const root of rootCollections){
     if(!validId(root?.id)||seenRoots.has(root.id))refuse();
     seenRoots.add(root.id);
     if(!ROOTS.has(root.id))unknownRootCollections++;
   }
   const scopes={};
   for(const [name,ownerField] of SCOPES){
     const group=name==='attemptsV2';
     const collection=group?db.collectionGroup(name):db.collection(name);
     const result=await collection.orderBy('__name__').limit(LIMIT+1).get();
     if(!Array.isArray(result?.docs)||result.docs.length>LIMIT+1)refuse();
     const counts={examined:0,matchedOwner:0,missingOwner:0,
       malformedOwner:0,brokenStudentLinks:0,truncated:result.docs.length>LIMIT};
     const seenPaths=new Set();
     for(const doc of result.docs.slice(0,LIMIT)){
       const path=doc?.ref?.path;
       if(!validPath(name,path)||seenPaths.has(path)||typeof doc.data!=='function')refuse();
       seenPaths.add(path);
       const row=doc.data();
       if(!row||typeof row!=='object'||Array.isArray(row))refuse();
       counts.examined++;
       const owner=row[ownerField];
       if(owner===undefined||owner===null){counts.missingOwner++;continue;}
       if(!validId(owner)){counts.malformedOwner++;continue;}
       if(owner!==ownerUid)continue; // Do not reveal other users' records.
       counts.matchedOwner++;
       if(name!=='attempts'&&name!=='skillStats'&&!group)continue;
       const studentId=group?path.split('/').at(-3):row.payload?.studentId;
       let broken=!validId(studentId);
       if(group&&row.studentId!==undefined&&row.studentId!==studentId)broken=true;
       if(!broken){
         const student=await db.collection('students').doc(studentId).get();
         const data=student?.exists===true?student.data():null;
         if(!data||data.ownerUserId!==ownerUid||
            (data.studentId!==undefined&&data.studentId!==studentId))broken=true;
       }
       if(broken)counts.brokenStudentLinks++;
     }
     scopes[name]=counts;
   }
   const user=await db.collection('users').doc(ownerUid).get();
   if(typeof user?.exists!=='boolean')refuse();
   // Always fail closed: bounded non-snapshot audit never authorizes erasure.
   return {schemaVersion:VERSION,status:'manual-review-required',
     ownershipAuditComplete:false,inventoryComplete:false,deletionEnabled:false,
     rootCollectionsExamined:seenRoots.size,unknownRootCollections,
     ownerUserDocumentPresent:user.exists,scopes};
 };
}
