package com.kynrek.spamreporter

import android.content.Context
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/**
 * Short record of each filing attempt (time, agency, spam sender's number, result or error), so a report that didn't go
 * through can be diagnosed later — the system log on some phones only keeps about a minute. No message text, no
 * personal details. Kept to ~200 KB (older half dropped), and removed by "Delete all my data" with everything else.
 */
object FilingLog {
    private val fmt = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US)
    private fun f(c: Context) = File(c.filesDir, "filing.log")
    @Synchronized fun add(c: Context, line: String) = runCatching {
        val file = f(c)
        if (file.length() > 200_000) file.writeText(file.readText().let { it.substring(it.length / 2).substringAfter('\n') })
        file.appendText("${fmt.format(Date())} ${line.replace('\n', ' ')}\n")
    }
}
