package com.example.data.generator

import com.example.data.local.ReferenceSheetEntity

/** Applies validated Firestore profiles to Room without changing an existing local row id. */
internal object ReferenceLibraryCacheReconciler {
    suspend fun reconcile(
        remoteSheets: List<ReferenceSheetEntity>,
        findLocal: suspend (String) -> ReferenceSheetEntity?,
        save: suspend (ReferenceSheetEntity) -> Unit
    ) {
        for (remote in remoteSheets) {
            val existing = findLocal(remote.contentHash)
            save(remote.copy(id = existing?.id ?: remote.id))
        }
    }
}
