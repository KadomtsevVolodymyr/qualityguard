package com.example.storerelease.net

import com.example.storerelease.BuildConfig

object ApiConfig {
    private const val BASE_URL = "http://api.storerelease.example.test/v1"
    private const val DEBUG_BASE_URL = "http://10.0.2.2:8080/v1"

    val baseUrl: String
        get() = if (BuildConfig.DEBUG) DEBUG_BASE_URL else BASE_URL

    fun checkoutUrl(sku: String) = "$BASE_URL/checkout/$sku"

    fun merchandiseUrl(sku: String) = "$BASE_URL/shop/$sku"
}
