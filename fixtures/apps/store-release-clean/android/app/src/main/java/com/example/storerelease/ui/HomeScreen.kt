package com.example.storerelease.ui

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.example.storerelease.ads.AdBanner

@Composable
fun HomeScreen(isPremium: Boolean) {
    Column {
        Text("Your launch lists")
        if (!isPremium) {
            AdBanner(adUnitId = "ca-app-pub-0000000000000000/0000000000")
        }
    }
}
