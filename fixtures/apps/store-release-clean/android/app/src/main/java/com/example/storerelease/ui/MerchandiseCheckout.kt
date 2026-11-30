package com.example.storerelease.ui

import androidx.compose.material3.Button
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import com.example.storerelease.net.ApiConfig

@Composable
fun MerchandiseCheckout(openUrl: (String) -> Unit) {
    Button(onClick = { openUrl(ApiConfig.merchandiseUrl("tote-bag-black")) }) {
        Text("Buy tote bag")
    }
}
