package com.example.storerelease

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import com.example.storerelease.ads.InterstitialLoader

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { AppNavHost() }
    }

    override fun onBackPressed() {
        InterstitialLoader.show(this)
        super.onBackPressed()
    }
}
