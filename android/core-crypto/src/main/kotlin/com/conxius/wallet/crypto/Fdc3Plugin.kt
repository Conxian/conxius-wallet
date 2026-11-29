package com.conxius.wallet.crypto

import android.content.Intent
import android.util.Log
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import org.json.JSONObject

/**
 * Conxian FDC3 bridge for Android.
 *
 * This is deliberately not a FDC3 Desktop Agent. It carries an already-resolved
 * standard intent and context in a versioned JSON envelope to a co-operating
 * Android application. A real FDC3 Desktop Agent API is provided by the
 * Conxian Connector on desktop.
 */
@CapacitorPlugin(name = "Fdc3")
class Fdc3Plugin : Plugin() {
    private val tag = "Fdc3Plugin"

    @PluginMethod
    fun raiseIntent(call: PluginCall) {
        val intentName = call.getString("intent")
        val fdc3Context = call.getObject("context")

        if (intentName == null || fdc3Context == null) {
            call.reject("Intent name and context are required")
            return
        }
        if (intentName !in STANDARD_INTENTS) {
            call.reject("Unsupported FDC3 intent: $intentName")
            return
        }
        if (validateContextType(fdc3Context) == null) {
            call.reject("Unsupported FDC3 context type")
            return
        }

        val envelope = JSONObject()
            .put("schema", ENVELOPE_SCHEMA)
            .put("intent", intentName)
            .put("context", JSONObject(fdc3Context.toString()))

        val androidIntent = Intent(ACTION_RAISE_INTENT).apply {
            type = "application/json"
            putExtra(EXTRA_ENVELOPE, envelope.toString())
        }

        try {
            context.startActivity(androidIntent)
            call.resolve()
        } catch (error: Exception) {
            Log.e(tag, "Failed to start Conxian FDC3 bridge receiver", error)
            call.reject("No Conxian FDC3 bridge receiver found for $intentName")
        }
    }

    @PluginMethod
    fun broadcast(call: PluginCall) {
        val fdc3Context = call.getObject("context") ?: return call.reject("Context required")
        if (validateContextType(fdc3Context) == null) {
            return call.reject("Unsupported FDC3 context type")
        }

        val envelope = JSONObject()
            .put("schema", ENVELOPE_SCHEMA)
            .put("context", JSONObject(fdc3Context.toString()))

        val broadcastIntent = Intent(ACTION_BROADCAST).apply {
            putExtra(EXTRA_ENVELOPE, envelope.toString())
        }
        context.sendBroadcast(broadcastIntent, BROADCAST_PERMISSION)
        call.resolve()
    }

    private fun validateContextType(context: JSObject): String? {
        val type = context.getString("type") ?: return null
        return type.takeIf { it.startsWith("fdc3.") || it.startsWith("conxian.") }
    }

    companion object {
        private const val ENVELOPE_SCHEMA = "conxian.fdc3.bridge.v1"
        private const val ACTION_RAISE_INTENT = "com.conxius.wallet.fdc3.RAISE_INTENT"
        private const val ACTION_BROADCAST = "com.conxius.wallet.fdc3.BROADCAST"
        private const val EXTRA_ENVELOPE = "conxian.fdc3.envelope"
        private const val BROADCAST_PERMISSION = "com.conxius.wallet.permission.FDC3_CONTEXT"

        private val STANDARD_INTENTS = setOf(
            "ViewInstrument",
            "ViewQuote",
            "StartPayment",
            "ViewOrders",
            "ViewHoldings",
            "ViewAnalysis",
            "ViewContact",
            "ViewProfile",
        )
    }
}
