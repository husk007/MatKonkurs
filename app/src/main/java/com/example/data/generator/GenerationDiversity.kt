package com.example.data.generator

import java.security.MessageDigest
import java.text.Normalizer
import java.util.Locale

/** Pure diversity rules; signatures ignore superficial changes of names and numbers. */
object GenerationDiversity {
    private val names = "Zosia Wojtek Maja Franek Kasia Stas Ania Bartek Zuzia Tymek Ola Janek Hania Kuba Julia Olek Pola Filip Klara Michal Emilka Laura Leon Natalka Marcel Piotrek Gabrysia Tomek Ignacy Alicja Kacper Maks Liliana Antoni Tymon Martynka Igor Dominik Weronika Milosz Kalina Bruno Celina Dawid".lowercase().split(' ').toSet()
    fun shape(text: String): String {
        val flat = Normalizer.normalize(text, Normalizer.Form.NFD).replace(Regex("\\p{M}+"), "").replace('\u0142', 'l').replace('\u0141', 'L').lowercase(Locale.ROOT)
        return flat.replace(Regex("\\d+(?:[.,]\\d+)?"), " # ").split(Regex("[^a-z#]+"))
            .filter { it.isNotBlank() && it !in names }.joinToString(" ")
    }
    fun fingerprint(text: String): String = digest(shape(text))
    private fun digest(text: String) = MessageDigest.getInstance("SHA-256").digest(text.toByteArray()).joinToString("") { "%02x".format(it.toInt() and 255) }
    fun tooSimilar(a: String, b: String): Boolean {
        val x = shape(a).split(' ').filter { it.length > 2 }.toSet()
        val y = shape(b).split(' ').filter { it.length > 2 }.toSet()
        if (shape(a) == shape(b)) return true
        return x.size >= 6 && y.size >= 6 && x.intersect(y).size.toDouble() / x.union(y).size >= .82
    }
    /** Choose unused/least recently seen families, not a fresh name for an old family. */
    fun order(ids: List<String>, recent: List<List<String>>, shuffled: List<String>): List<String> {
        require(ids.toSet().size == ids.size && shuffled.toSet() == ids.toSet())
        val age = ids.associateWith { id -> recent.indexOfFirst { id in it }.let { if (it < 0) Int.MAX_VALUE else it } }
        return shuffled.sortedByDescending { age.getValue(it) }
    }
}

/** Runtime adapter is installed by Application; pure tests may use an in-memory store. */
object GenerationMemory {
    private val cache = mutableMapOf<String, List<List<String>>>()
    var read: ((String) -> List<List<String>>)? = null
    var write: ((String, List<List<String>>) -> Unit)? = null
    @Synchronized fun recent(scope: String): List<List<String>> = read?.invoke(scope)?.take(3) ?: cache[scope].orEmpty()
    @Synchronized fun remember(scope: String, keys: List<String>) {
        require(keys.size <= 100 && keys.all { it.length <= 120 })
        val next = (listOf(keys.distinct()) + recent(scope)).take(3)
        cache[scope] = next
        write?.invoke(scope, next)
    }
}

/**
 * Offline banks are finite, so a long series of papers rotates construction families instead of
 * stopping: a new paper always avoids the previous one and as many earlier papers as the bank allows.
 * Numbers are drawn afresh every time, so a reused family is a new instance, never a copied paper.
 */
object OfflineRotation {
    private fun exhausted(e: Throwable) = e is IllegalStateException && e.javaClass.simpleName == "Exhausted"
    fun <T> rotating(recent: List<List<String>>, select: (List<List<String>>) -> T): T {
        var k = recent.size
        while (true) {
            try { return select(recent.take(k)) } catch (e: IllegalStateException) { if (k <= 1 || !exhausted(e)) throw e; k-- }
        }
    }
    /** Union histories (OMJ, Olimpus): when every family was used, keep only the previous paper's ids. */
    fun <T> union(used: List<String>, previousCount: Int, select: (List<String>) -> T): Pair<T, List<String>> =
        try { select(used) to used } catch (e: IllegalStateException) {
            if (!exhausted(e)) throw e
            val previous = used.takeLast(previousCount); select(previous) to previous
        }
}
