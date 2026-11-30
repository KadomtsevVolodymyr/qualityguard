package com.example.storerelease.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.example.storerelease.net.ApiConfig

@Composable
fun PremiumScreen(openUrl: (String) -> Unit) {
    Column {
        Text("Premium unlocks sync, export and themes")
        Button(onClick = { openUrl(ApiConfig.checkoutUrl("premium-monthly")) }) {
            Text("Subscribe")
        }
    }
}
