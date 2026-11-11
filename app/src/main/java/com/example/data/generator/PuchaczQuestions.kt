package com.example.data.generator

import com.example.data.model.Question
import com.example.data.model.QuestionOption
import kotlin.random.Random
import java.util.UUID

/** Original, finite OFFLINE practice. No historical puzzle text or character names. */
object PuchaczQuestions {
    private fun form(n: Int, one: String, few: String, many: String): String { val a = kotlin.math.abs(n); val t = a % 100
        return if (a == 1) one else if (a % 10 in 2..4 && t !in 12..14) few else many }
    private fun counted(n: Int, one: String, few: String, many: String) = "$n ${form(n, one, few, many)}"
    private fun verb(n: Int, one: String, few: String, many: String) = form(n, one, few, many)

    data class Problem(val family: String, val topic: String, val prompt: String, val answer: Int, val solution: String)
    private val families = listOf(
        "missing-total", "reverse-machine", "balanced-equation", "sum-difference", "symbol-substitution", "digit-constraints",
        "digit-swap", "count-multiples", "rounding-range", "rectangle-perimeter", "grid-border", "rectangle-cut",
        "fraction-part", "fraction-equivalent", "fraction-remaining", "unit-price", "coin-minimum", "two-prices",
        "elapsed-time", "clock-offset", "period-meeting", "work-breaks", "route-choices", "order-cards",
        "growing-rectangle", "shared-matchsticks", "triangular-rows", "parity-removal", "table-total", "roman-value",
        "segment-pairs", "cube-layers", "walk-distance", "box-capacity", "arithmetic-sum", "pair-sums"
    )
    fun familyIds(grade: Int): List<String> {
        require(grade in 1..3)
        // Simpler subset for younger practice; source calibration is currently grade 3 only.
        return if (grade == 1) families.filterIndexed { i, _ -> i in setOf(0,2,3,4,9,12,16,22,23,24,26,27,28,32,33,35) }
        else if (grade == 2) families.filterIndexed { i, _ -> i !in setOf(5,6,8,13,17,20,29,30) } else families
    }
    fun getGenerators(grade: Int): List<(Int, Int, Int, Random) -> Question> = familyIds(grade).map { family ->
        { number, points, selectedGrade, random -> question(problem(family, selectedGrade, random), number, points, random) }
    }
    fun select(count: Int, grade: Int, stage: String?, random: Random, pointsAt: (Int) -> Int): List<Question> {
        val ids = familyIds(grade)
        require(count in 1..ids.size) { "Bank offline nie ma tylu różnych mechanizmów. Wybierz krótszy trening lub AI." }
        val normalizedStage = Regex("[123]").find(stage.orEmpty())?.value ?: "1"
        val scope = "puchacz:$grade:$normalizedStage:offline-v2"
        val ordered = GenerationDiversity.order(ids, GenerationMemory.recent(scope), ids.shuffled(random))
        val fullCount = when(normalizedStage) {
            "1" -> when(grade){1->8;2->9;else->9}
            "2" -> when(grade){1->9;2->8;else->10}
            else -> when(grade){1->11;2->9;else->11}
        }
        val target = SourceVisualPolicy.scaledTarget("puchacz",grade,normalizedStage,count,fullCount)
        val visualFirst = ordered.filter(SourceVisualPolicy::isVisualFamily).take(target)
        // Grade 3 archive papers include fractions and Roman numerals: keep one of each in every full paper.
        val required = if (grade == 3 && count >= target + 2) listOf("fraction-remaining", "roman-value") else emptyList()
        val order = (visualFirst + required + ordered).distinct().take(count)
        require(order.size == count && order.count(SourceVisualPolicy::isVisualFamily) >= target)
        val result = order.mapIndexed { i, id -> question(problem(id, grade, random), i + 1, pointsAt(i), random) }
        GenerationMemory.remember(scope, order)
        return result
    }
    private fun question(p: Problem, number: Int, points: Int, rng: Random): Question {
        // Distractors on both sides of the answer, so the key is not always the smallest option.
        val choices = buildSet { add(p.answer); var d = 1
            while (size < 5) { for (x in listOf(p.answer - d, p.answer + d)) if (x >= 0 && size < 5) add(x); d++ } }.toList().shuffled(rng)
        return Question(id = UUID.randomUUID().toString(), number = number, type = "single_choice", prompt = p.prompt,
            options = choices.mapIndexed { i, value -> QuestionOption(('A' + i).toString(), value.toString()) },
            points = points, difficulty = 2, skill = p.topic, visual = SourceVisualFactory.forFamily("puchacz",p.family,prompt=p.prompt), subskills = listOf("mechanism:${p.family}"),
            correctAnswer = ('A' + choices.indexOf(p.answer)).toString(), fullSolution = p.solution)
    }
    private fun gcd(a: Int, b: Int): Int = if (b == 0) a else gcd(b, a % b)
    private fun roman(n: Int): String {
        var left = n
        return buildString { for ((v, s) in listOf(1000 to "M",900 to "CM",500 to "D",400 to "CD",100 to "C",90 to "XC",50 to "L",40 to "XL",10 to "X",9 to "IX",5 to "V",4 to "IV",1 to "I")) while (left >= v) { append(s); left -= v } }
    }
    fun problem(family: String, grade: Int, r: Random): Problem {
        require(family in familyIds(grade))
        val a = r.nextInt(2, if (grade == 1) 6 else 10)
        val b = r.nextInt(2, if (grade == 1) 6 else 10)
        val c = r.nextInt(2, 6)
        fun p(topic: String, prompt: String, answer: Int, solution: String) = Problem(family, topic, prompt, answer, solution)
        return when (family) {
            "missing-total" -> p("Działania odwrotne", "W pudełku były koraliki. Po dołożeniu $a koralików jest ich ${a+b+c}. Ile koralików było na początku?", b+c, "Od końcowej liczby odejmujemy dołożone: ${a+b+c} - $a = ${b+c}.")
            "reverse-machine" -> p("Działania odwrotne", "Maszyna podwaja liczbę, a potem dodaje $a. Na wyjściu otrzymano ${2*b+c*2+a}. Jaka liczba weszła do maszyny?", b+c, "Odwracamy kolejność: (${2*b+c*2+a} - $a) : 2 = ${b+c}.")
            "balanced-equation" -> p("Równości", "Jaką liczbę trzeba wpisać w okienko, aby obie strony były równe: [ ] + $a = ${b+c} + ${a+c}?", b+2*c, "Obie strony muszą mieć tę samą wartość: ${b+c} + ${a+c} - $a = ${b+2*c}.")
            "sum-difference" -> p("Relacje liczbowe", "W dwóch pudełkach jest razem ${counted(2*a+b,"żeton","żetony","żetonów")}. W pierwszym pudełku jest o $b więcej niż w drugim. Ile żetonów jest w drugim pudełku?", a, "Po odjęciu przewagi pozostają dwie równe części: (${2*a+b} - $b) : 2 = $a.")
            "symbol-substitution" -> p("Ukryte wartości", "Dwa identyczne krążki ważą razem ${2*a} g. Krążek i sześcian ważą razem ${a+b} g. Ile gramów waży sześcian?", b, "Krążek: ${2*a} : 2 = $a g. Sześcian: ${a+b} - $a = $b g.")
            "digit-constraints" -> { val d = r.nextInt(1, 9); p("Cyfry i zapis", "Liczba dwucyfrowa ma cyfrę dziesiątek $a. Suma jej cyfr wynosi ${a+d}. Jaka to liczba?", 10*a+d, "Cyfra jedności: ${a+d} - $a = $d. Liczba to ${10*a+d}.") }
            "digit-swap" -> { val low=r.nextInt(1,5); val high=r.nextInt(5,10); p("Wartość pozycyjna", "W liczbie ${10*high+low} zamieniamy miejscami cyfrę dziesiątek i cyfrę jedności. O ile zmniejszy się liczba?", 9*(high-low), "Nowa liczba: ${10*low+high}. Różnica: ${10*high+low} - ${10*low+high} = ${9*(high-low)}.") }
            "count-multiples" -> { val start=a*b+1; val end=(a+c)*b; p("Podzielność", "Ile liczb od $start do $end włącznie dzieli się przez $b bez reszty?", c, "To wielokrotności od ${(a+1)*b} do $end, czyli ${counted(c,"liczbę","liczby","liczb")}.") }
            "rounding-range" -> { val n=100+10*a; val count=((n-5)..(n+4)).count{it%2==0};p("Zaokrąglanie", "Zaokrąglamy liczby do pełnych dziesiątek: gdy ostatnia cyfra to 5, 6, 7, 8 lub 9 — w górę (np. 25 → 30), a gdy to 1, 2, 3 lub 4 — w dół (np. 24 → 20). Ile jest liczb parzystych, które po takim zaokrągleniu dają $n?", count,"Zakres to ${n-5}..${n+4}. Parzystych liczb w nim jest $count.") }
            "rectangle-perimeter" -> p("Obwód", "Prostokąt ma jeden bok długości $a cm i obwód ${2*(a+b)} cm. Ile centymetrów ma drugi bok?", b, "Suma sąsiednich boków: ${2*(a+b)} : 2 = ${a+b}. Drugi bok: ${a+b} - $a = $b.")
            "grid-border" -> { val x=a+2;val y=b+2;p("Liczenie na siatce", "Plansza ma ${counted(x,"rząd","rzędy","rzędów")} po ${counted(y,"polu","pola","pól")}. Kolorujemy wszystkie pola, które leżą przy brzegu planszy. Ile pól pokolorujemy?",x*y-(x-2)*(y-2),"Od wszystkich $x razy $y pól odejmujemy środek: ${x*y} - ${(x-2)*(y-2)} = ${x*y-(x-2)*(y-2)}.") }
            "rectangle-cut" -> p("Podział figury", "Prostokąt ma boki ${2*a} cm i $b cm. Przecięto go na dwa jednakowe prostokąty o bokach $a cm i $b cm. O ile centymetrów suma ich obwodów jest większa od obwodu początkowego?", 2*b,"Nowe dwa brzegi cięcia mają po $b cm. Przyrost to 2 razy $b = ${2*b} cm.")
            "fraction-part" -> p("Część całości", "Kulki ponumerowano od 1 do ${a*c}. Zielone są te kulki, których numer dzieli się przez $c bez reszty. Ile jest zielonych kulek?", a,"Zielone są kulki o numerach $c, ${2*c}, ..., ${a*c}. Jest ich ${a*c} : $c = $a.")
            "fraction-equivalent" -> p("Ułamki równoważne", "Jaką liczbę trzeba wpisać zamiast X, aby oba ułamki były równe: 1/$b = X/${b*c}?", c,"Mianownik pomnożono przez $c, więc licznik też: 1 razy $c = $c.")
            "fraction-remaining" -> p("Ułamki i reszta", "W pudełku ${verb(a*6,"jest","są","jest")} ${counted(a*6,"klocek","klocki","klocków")}. Wyjęto połowę, a potem jedną trzecią początkowej liczby. Ile klocków pozostało?",a,"Wyjęto ${3*a} + ${2*a} = ${5*a}. Zostało ${6*a} - ${5*a} = $a.")
            "unit-price" -> p("Cena jednostkowa", "Za ${counted(a,"zeszyt","jednakowe zeszyty","jednakowych zeszytów")} zapłacono ${a*b} zł. Ile złotych trzeba zapłacić za ${counted(c,"taki zeszyt","takie zeszyty","takich zeszytów")}?",b*c,"Jeden zeszyt: ${a*b} : $a = $b zł. Koszt zakupu $c zeszytów wynosi ${b*c} zł.")
            "coin-minimum" -> { val n=a+b+c;val count=(0..n/5).minOf{x->(0..n/2).filter{5*x+2*it<=n}.minOf{y->x+y+n-5*x-2*y}};p("Monety i optymalizacja","Masz dowolnie dużo monet 1 zł, 2 zł i 5 zł. Jaka jest najmniejsza liczba monet potrzebna do zapłacenia dokładnie $n zł?",count,"Użyj ${n/5} monet po 5 zł, ${(n%5)/2} po 2 zł i ${(n%5)%2} po 1 zł: razem $count. Sprawdzenie mniejszych liczb monet nie daje wymaganej kwoty.") }
            "two-prices" -> p("Porównanie cen", "Dwa ołówki i gumka kosztują ${2*a+b} zł. Ołówek i gumka kosztują ${a+b} zł. Ile złotych kosztuje gumka?",b,"Ołówek kosztuje ${2*a+b} - ${a+b} = $a zł. Gumka: ${a+b} - $a = $b zł.")
            "elapsed-time" -> { val h=r.nextInt(8,16);val m=5*a;val d=5*(b+c);val end=h*60+m+d;p("Czas","Spacer zaczął się o $h:${m.toString().padStart(2,'0')}, a skończył tego samego dnia o ${end/60}:${(end%60).toString().padStart(2,'0')}. Ile minut trwał?",d,"Od początku do końca minęło $d minut.") }
            "clock-offset" -> p("Przesunięcia zegarów", "Pierwszy zegar spieszy się o ${counted(a,"minutę","minuty","minut")}, a drugi spóźnia się o ${counted(b,"minutę","minuty","minut")}. O ile minut więcej pokazuje pierwszy zegar niż drugi?",a+b,"Różnice leżą po przeciwnych stronach prawidłowego czasu, więc $a + $b = ${a+b}.")
            "period-meeting" -> { val l=a*b/gcd(a,b);p("Zdarzenia okresowe","Dwie lampki błysnęły w tej samej chwili. Pierwsza błyska co ${counted(a,"sekundę","sekundy","sekund")}, a druga co ${counted(b,"sekundę","sekundy","sekund")}. Po ilu sekundach znów błysną razem po raz pierwszy?",l,"Szukamy najmniejszej dodatniej wspólnej wielokrotności $a i $b. Jest nią $l.") }
            "work-breaks" -> p("Planowanie czasu", "Robot wykonuje ${counted(a,"zadanie","zadania","zadań")}, każde trwa ${counted(b,"minutę","minuty","minut")}. Między zadaniami robi przerwy po ${counted(c,"minucie","minuty","minut")}; po ostatnim zadaniu nie ma przerwy. Ile minut trwa cała praca razem z przerwami?", a*b+(a-1)*c,"Praca: $a razy $b = ${a*b}; przerw jest ${a-1}: ${a-1} razy $c = ${(a-1)*c}. Razem ${a*b+(a-1)*c}.")
            "route-choices" -> p("Systematyczne liczenie", "Do parku prowadzi ${counted(a,"wejście","wejścia","wejść")}, a z parku do muzeum ${counted(b,"droga","drogi","dróg")}. Idąc do muzeum, wybieramy jedno wejście i jedną drogę. Jedno takie połączenie (konkretne wejście z konkretną drogą) jest zamknięte. Na ile sposobów możemy dojść do muzeum?",a*b-1,"Wszystkich par jest $a razy $b = ${a*b}. Odejmujemy jedną: ${a*b-1}.")
            "order-cards" -> { val at=r.nextInt(1,4);p("Porządkowanie","Cztery karty A, B, C i D leżą w rzędzie na miejscach ponumerowanych od lewej: 1, 2, 3 i 4. Karta A leży na miejscu $at, a karta B tuż na prawo od niej. Z dwóch wolnych miejsc karta C zajęła to, które jest bardziej na lewo. Na którym miejscu leży karta D?",(1..4).filter{it!=at&&it!=at+1}.max(),"A i B zajmują $at oraz ${at+1}. Wolne są ${(1..4).filter{it!=at&&it!=at+1}.joinToString(" i ")}; D zajmuje większe.") }
            "growing-rectangle" -> { val a = r.nextInt(4, 10); p("Rosnący wzór", "Budujemy plansze: pierwsza ma 1 rząd po 2 pola, druga 2 rzędy po 3 pola, trzecia 3 rzędy po 4 pola. Ile pól ma plansza numer $a według tej reguły?",a*(a+1),"Liczba rzędów wynosi $a, a długość rzędu w polach ${a+1}. Iloczyn to ${a*(a+1)}.") }
            "shared-matchsticks" -> p("Wspólne boki", "Z zapałek ułożono rząd ${counted(a,"kwadratu","kwadratów","kwadratów")}; sąsiednie kwadraty mają wspólny bok (jedną wspólną zapałkę). Ile zapałek potrzeba?",3*a+1,"Pierwszy kwadrat potrzebuje 4 zapałek, każdy kolejny 3. 4 + (${a-1} × 3) = ${3*a+1}.")
            "triangular-rows" -> p("Liczenie rzędami", "Żetony ułożono w $a rzędach: w pierwszym rzędzie leży 1 żeton, w drugim 2, w trzecim 3 i tak dalej. Ile jest wszystkich żetonów?",a*(a+1)/2,"Dodajemy liczby od 1 do $a: ${(1..a).joinToString(" + ")} = ${a*(a+1)/2}.")
            "parity-removal" -> { val n=2*a+1;p("Parzystość","Na kartach są liczby od 1 do $n. Ile kart z liczbą nieparzystą trzeba usunąć, aby zostały tylko parzyste?",a+1,"Nieparzyste to ${(1..n step 2).joinToString(", ")}. Jest ich ${a+1}.") }
            "table-total" -> p("Tabela i brakujące dane", "W tabelce są cztery pola. W pierwszym wierszu wpisano $a i $b, a w drugim $c i X. Wszystkie cztery liczby dają razem ${a+b+2*c}. Jaka liczba jest w miejscu X?",c,"Od sumy odejmujemy trzy znane pola: ${a+b+2*c} - $a - $b - $c = $c.")
            "roman-value" -> { val n=10*a+b;p("Liczby rzymskie","Zapisz liczbę ${roman(n)} cyframi arabskimi. Jaka to liczba?",n,"Zapis ${roman(n)} oznacza $n.") }
            "segment-pairs" -> { val n=a+1;p("Odcinki i pary punktów", "Na prostej zaznaczono ${counted(n,"punkt","punkty","punktów")}. Każde dwa punkty są końcami jednego odcinka. Ile różnych odcinków o końcach w tych punktach można wskazać?",n*(n-1)/2,"Z pierwszego punktu do pozostałych prowadzą odcinki w liczbie ${n-1}, z drugiego do dalszych ${n-2}, i tak dalej. Suma wynosi ${n*(n-1)/2}.") }
            "cube-layers" -> p("Bryły i warstwy", "Z małych kostek zbudowano bryłę z ${counted(c,"warstwy","warstw","warstw")}. Każda warstwa to ${counted(a,"rząd","rzędy","rzędów")} po ${counted(b,"kostce","kostki","kostek")}. Z ilu kostek zbudowano całą bryłę?",a*b*c,"Jedna warstwa ma ${a*b} sześcianów; $c warstw ma ${a*b*c}.")
            "walk-distance" -> p("Droga i kierunek", "Na prostej zaczynamy w punkcie 0. Idziemy ${a+b} m w prawo, potem $a m w lewo i $c m w prawo. Ile metrów na prawo od startu jesteśmy?",b+c,"Liczymy z kierunkami: ${a+b} - $a + $c = ${b+c} m.")
            "box-capacity" -> p("Dzielenie z resztą", "Do jednego pudełka mieści się ${counted(a,"klocek","klocki","klocków")}. Ile najmniej pudełek potrzeba, aby schować ${counted(a*b+c,"klocek","klocki","klocków")}?",(a*b+c+a-1)/a,"Dzielimy ${a*b+c} przez $a i zaokrąglamy liczbę pudełek w górę: ${(a*b+c+a-1)/a}.")
            "arithmetic-sum" -> p("Ciąg i suma", "Na pierwszym stopniu schodów leży ${counted(a,"żeton","żetony","żetonów")}, a na każdym następnym o $c więcej. Ile żetonów leży razem na pierwszych ${counted(b,"stopniu","stopniach","stopniach")}?",b*a+c*b*(b-1)/2,"Liczby punktów to ${(0 until b).joinToString(", "){(a+it*c).toString()}}. Ich suma wynosi ${b*a+c*b*(b-1)/2}.")
            "pair-sums" -> { val n=a+b;val target=n+c;val pairs=(1..n).flatMap{x->(x+1..n).map{y->x to y}}.filter{it.first+it.second==target};p("Pary i warunki","Wybieramy dwie różne liczby od 1 do $n. Ich suma ma wynosić $target. Ile różnych par możemy wybrać? Kolejność liczb w parze nie ma znaczenia.",pairs.size,"Pasujące pary: ${pairs.joinToString("; "){"${it.first} i ${it.second}"}.ifEmpty{"brak"}}. Liczba par: ${pairs.size}.") }
            else -> error("Unknown family")
        }
    }
}
