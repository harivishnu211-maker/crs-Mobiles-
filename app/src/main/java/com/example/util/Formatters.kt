package com.example.util

import com.google.firebase.Timestamp
import java.text.DecimalFormat
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.roundToLong

object Formatters {
    private val wholeFormat = DecimalFormat("#,##0")
    private val decimalFormat = DecimalFormat("#,##0.00")

    fun currency(amount: Double, symbol: String = "₹"): String {
        val isWhole = kotlin.math.abs(amount - amount.roundToLong().toDouble()) < 0.005
        val formatted = if (isWhole) wholeFormat.format(amount) else decimalFormat.format(amount)
        return "$symbol$formatted"
    }

    fun currencyExact(amount: Double, symbol: String = "₹"): String {
        return "$symbol${decimalFormat.format(amount)}"
    }

    fun date(millis: Long): String {
        return SimpleDateFormat("dd MMM yyyy", Locale.getDefault()).format(Date(millis))
    }

    fun date(timestamp: Timestamp?): String {
        val millis = timestamp?.toDate()?.time ?: System.currentTimeMillis()
        return date(millis)
    }

    fun dateTime(millis: Long): String {
        return SimpleDateFormat("dd MMM yyyy, hh:mm a", Locale.getDefault()).format(Date(millis))
    }

    fun dateTime(timestamp: Timestamp?): String {
        val millis = timestamp?.toDate()?.time ?: System.currentTimeMillis()
        return dateTime(millis)
    }
}
