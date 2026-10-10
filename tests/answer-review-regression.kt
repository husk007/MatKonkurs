package regression
import com.example.data.generator.*
import com.example.data.model.*
import com.example.diagnostics.*
import java.io.*
import java.nio.file.Files

fun main() {
 var count=0
 fun test(name:String, f:()->Unit) { f(); count++; println("PASS $name") }
 fun rejected(f:()->Unit) { var caught=false; try { f() } catch(_:Exception) { caught=true }; check(caught) }
 fun v(answer:Boolean=true, reason:String="correct", confidence:Double=.95)=AnswerReviewPolicy.Verdict(answer,reason,true,confidence,"Test feedback")
 fun score(q:Question,answer:String,review:OpenEvaluationResult?=null,model:String="puchacz")=DeterministicScorer.scoreTest("t","pupil","puchacz","Puchacz",3,mode="quick",scoringModel=model,startPoints=0,maxPoints=q.points,questions=listOf(q),studentAnswers=mapOf(q.id to answer),durationSeconds=1,descriptiveReviews=if(review==null) emptyMap() else mapOf(q.id to review))
 test("No hidden substring grading for descriptive, even literal equality") { rejected { DeterministicScorer.checkAnswer(Question(),"20") }; rejected { score(Question(),"20") } }
 test("20 zl accepted as correct conclusion, missing reasoning earns partial") { val r=AnswerReviewPolicy.combine("open_reasoning",2,v(reason="missing"),v(reason="missing")); val x=score(Question(correctAnswer="Zarobil 20 zl"),"20 zl",r); check(x.totalPoints==1.0 && x.wrongCount==0 && !x.evaluations[0].isCorrect && x.evaluations[0].openEvaluation!=null) }
 test("Goat paraphrase with mocked correct semantic verdict, short text full score") { val r=AnswerReviewPolicy.combine("short_text",2,v(reason="not_required"),v(reason="not_required")); check(score(Question(type="short_text",correctAnswer="Koze"),"Musi najpierw przewiezc koze.",r).correctCount==1) }
 test("Three coins with bad construction is not fully correct") { val r=AnswerReviewPolicy.combine("open_reasoning",2,v(reason="incorrect"),v(reason="incorrect")); check(r.awardedPoints==1.0) }
 test("Correct alternative method full points") { check(AnswerReviewPolicy.combine("open_reasoning",2,v(),v()).awardedPoints==2.0) }
 test("Partial reasoning and correct result quarter-point policy") { check(AnswerReviewPolicy.combine("open_reasoning",1,v(reason="partial"),v(reason="partial")).awardedPoints==.75) }
 test("Incorrect result and reasoning zero; no invented penalty") { val r=AnswerReviewPolicy.combine("open_reasoning",4,v(false,"incorrect"),v(false,"incorrect")); check(score(Question(points=4),"wrong",r,"alfik").earnedPoints==0.0) }
 test("Disagreement does not become zero") { rejected { AnswerReviewPolicy.combine("open_reasoning",2,v(),v(false)) } }
 test("Bad key and low confidence reject") { rejected { AnswerReviewPolicy.combine("open_reasoning",2,v().copy(keyValid=false),v()) }; rejected { AnswerReviewPolicy.combine("open_reasoning",2,v(confidence=.5),v()) } }
 test("Wrong types and nonfinite values reject") { rejected { AnswerReviewPolicy.combine("open_reasoning",2,v(reason="not_required"),v(reason="not_required")) }; rejected { AnswerReviewPolicy.combine("short_text",2,v(confidence=Double.NaN),v()) } }
 test("Blank skipped without AI") { check(score(Question()," ").skippedCount==1) }
 test("Choice questions and penalty unchanged") { val q=Question(type="single_choice",correctAnswer="B",options=listOf(QuestionOption("A","1"),QuestionOption("B","2"))); check(score(q,"B").earnedPoints==2.0); check(score(q,"A",model="kangur").earnedPoints==-.5) }
 test("Multiple choice exact set and T/F partial") { check(DeterministicScorer.checkAnswer(Question(type="multiple_choice",correctAnswer="A,C"),"C,A")); check(score(Question(type="true_false_statements",points=1,correctAnswer="a:T,b:N,c:T"),"a:T,b:N,c:N",model="omj_test").earnedPoints==.5) }
 test("Closed numeric matching does not use first number or ignore incompatible units") { val q=Question(type="numeric",correctAnswer="20 zl"); check(DeterministicScorer.checkAnswer(q,"20 PLN")); check(!DeterministicScorer.checkAnswer(q,"20 kg")); check(!DeterministicScorer.checkAnswer(q,"20 to zle, wynik 30")) }
 test("Reviewed result version separate from competition score") { val r=AnswerReviewPolicy.combine("open_reasoning",2,v(),v()); check(score(Question(),"long answer",r).scoringModel.endsWith(AnswerReviewPolicy.VERSION)) }
 val dir=Files.createTempDirectory("mk-review-tests").toFile()
 try {
  val journal=DiagnosticJournal(File(dir,"logs"))
  test("Empty journal is an explicit nonempty report") { check(journal.report().contains("No retained events")) }
  test("Real event write and read, Polish UTF-8 round trip") { journal.write(DiagnosticEvent.DIAGNOSTIC_SELF_TEST); val bytes=(journal.report()+"\u017b\u00f3\u0142\u0107").toByteArray(); var output=ByteArrayOutputStream(); check(VerifiedLogExport.write(bytes,{output},{ByteArrayInputStream(output.toByteArray())})==bytes.size) }
  test("Failed output stream rejected") { rejected { VerifiedLogExport.write(byteArrayOf(1),{null},{null}) } }
  test("Empty output silently dropped by provider detected") { rejected { VerifiedLogExport.write(byteArrayOf(1),{ByteArrayOutputStream()},{ByteArrayInputStream(byteArrayOf())}) } }
  test("Truncated, corrupt and extra bytes detected") { for(bytes in listOf(byteArrayOf(1),byteArrayOf(1,3),byteArrayOf(1,2,3))) rejected { VerifiedLogExport.write(byteArrayOf(1,2),{ByteArrayOutputStream()},{ByteArrayInputStream(bytes)}) } }
  test("Write failures never return success") { rejected { VerifiedLogExport.write(byteArrayOf(1),{object:OutputStream(){override fun write(b:Int){throw IOException("disk")}}},{null}) } }
  test("Empty and oversized report rejected before creating output") { var opened=false; for (b in listOf(byteArrayOf(),ByteArray(VerifiedLogExport.MAX_BYTES+1))) rejected { VerifiedLogExport.write(b,{opened=true;ByteArrayOutputStream()},{null}) }; check(!opened) }
  test("No exception message secrets enter report") { journal.write(DiagnosticEvent.REVIEW_FAILED,IllegalStateException("secret-pupil-token")); val r=journal.report(); check(r.contains("IllegalStateException") && !r.contains("secret-pupil-token")) }
  test("Crash handler delegates original error") { var same=false; val x=RuntimeException("private"); DiagnosticCrashHandler(journal,Thread.UncaughtExceptionHandler{_,err->same=err===x}).uncaughtException(Thread.currentThread(),x); check(same && journal.report().contains("LAST UNCAUGHT EXCEPTION")) }
 } finally { dir.deleteRecursively() }
 println("$count scoped checks passed; AI semantic verdicts are fixtures, not live Gemini.")
}
