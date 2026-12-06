plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.android.library) apply false
    alias(libs.plugins.compose.compiler) apply false
    alias(libs.plugins.ksp) apply false
}

// Capacitor plugin modules read rootProject.ext.compileSdkVersion; without this
// they fall back to 36 and fail the AAR metadata check against Capacitor 9.
apply(from = "variables.gradle")

allprojects {
    repositories {
        google()
        mavenCentral()
    }
}
