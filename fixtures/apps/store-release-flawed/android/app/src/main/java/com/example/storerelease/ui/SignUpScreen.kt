package com.example.storerelease.ui

import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable

@Composable
fun SignUpScreen(onCreate: () -> Unit) {
    Button(onClick = onCreate) { Text("Create account") }
}
