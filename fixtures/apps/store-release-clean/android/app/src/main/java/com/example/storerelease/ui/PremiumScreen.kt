package com.example.storerelease.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable

@Composable
fun PremiumScreen(onSubscribe: (String) -> Unit, onRestore: () -> Unit) {
    Column {
        Text("Premium removes ads and unlocks sync, export and themes")
        Button(onClick = { onSubscribe("premium_monthly") }) { Text("Subscribe") }
        Button(onClick = onRestore) { Text("Restore purchases") }
    }
}
