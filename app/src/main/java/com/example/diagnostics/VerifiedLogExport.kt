package com.example.diagnostics

import java.io.InputStream
import java.io.OutputStream
import java.io.IOException

/** A success message is allowed only after closing and reading back the written bytes. */
object VerifiedLogExport {
    const val MAX_BYTES = 1024 * 1024
    fun write(bytes: ByteArray, openOutput: () -> OutputStream?, openInput: () -> InputStream?): Int {
        require(bytes.isNotEmpty() && bytes.size <= MAX_BYTES) { "Empty or oversized report" }
        (openOutput() ?: throw IOException("No output stream")).use { stream ->
            stream.write(bytes)
            stream.flush()
        }
        (openInput() ?: throw IOException("No verification stream")).use { stream ->
            var offset = 0
            val buffer = ByteArray(8192)
            while (true) {
                val read = stream.read(buffer)
                if (read < 0) break
                if (read == 0) throw IOException("Read stalled")
                if (offset + read > bytes.size) throw IOException("Export length mismatch")
                for (i in 0 until read) if (buffer[i] != bytes[offset + i]) throw IOException("Export content mismatch")
                offset += read
            }
            if (offset != bytes.size) throw IOException("Export truncated")
        }
        return bytes.size
    }
}
