package com.example.storerelease.location

import android.Manifest

object NearbyLocator {
    val requiredPermissions: Array<String> = arrayOf(Manifest.permission.ACCESS_FINE_LOCATION)

    fun shouldRequest(granted: Set<String>): Boolean =
        requiredPermissions.any { it !in granted }
}
