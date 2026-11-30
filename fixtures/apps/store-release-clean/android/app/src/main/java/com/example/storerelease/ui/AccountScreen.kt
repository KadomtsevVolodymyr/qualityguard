package com.example.storerelease.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable

@Composable
fun AccountScreen(onDeleteAccount: () -> Unit, onOpenPrivacyPolicy: () -> Unit) {
    Column {
        Button(onClick = onDeleteAccount) { Text("Delete account") }
        Text("Deletes your account and data on our servers. This cannot be undone.")
        Button(onClick = onOpenPrivacyPolicy) { Text("Privacy policy") }
    }
}
