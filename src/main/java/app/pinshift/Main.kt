package app.pinshift

import android.app.*
import android.content.Intent
import android.os.*
import android.provider.Settings
import android.view.*
import android.webkit.*
import org.json.JSONObject

class Main : Activity() {
    private lateinit var web: WebView
    private val main = Handler(Looper.getMainLooper())
    private val fix by lazy {
        DeviceFix(this) { location, message ->
            val data = JSONObject().put("error", message)
            if (location != null) data.put("lat", location.latitude).put("lon", location.longitude)
            if (ready && !isDestroyed) web.evaluateJavascript("devicePosition($data)",null)
        }
    }
    private fun navigateBack() {
        if (!ready) { moveTaskToBack(true); return }
        web.evaluateJavascript("window.handleBack && handleBack()") {
            if (it != "true") moveTaskToBack(true)
        }
    }
    override fun onBackPressed() = navigateBack()
    private var ready = false
    // The service owns playback. Suspending this UI refresh must never pause GPS.
    private val poll = object: Runnable {
        override fun run() {
            if(ready) {
                val state = Simulation.active?.status() ?: JSONObject().put("error",Simulation.error)
                web.evaluateJavascript("syncState($state)",null)
            }
            main.postDelayed(this,500)
        }
    }
    override fun onCreate(saved: Bundle?) {
        super.onCreate(saved)
        if (Build.VERSION.SDK_INT >= 33) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(0) { navigateBack() }
        }
        web = WebView(this)
        val frame = android.widget.FrameLayout(this)
        val dark = android.graphics.Color.rgb(21, 31, 48)
        frame.setBackgroundColor(dark)
        web.setBackgroundColor(dark)
        window.statusBarColor = dark
        window.navigationBarColor = dark
        frame.addView(web)
        setContentView(frame)
        if(Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false)
            frame.setOnApplyWindowInsetsListener { v,w ->
                val inset = w.getInsets(WindowInsets.Type.systemBars() or WindowInsets.Type.ime() or WindowInsets.Type.displayCutout())
                v.setPadding(inset.left,inset.top,inset.right,inset.bottom)
                WindowInsets.CONSUMED
            }
        }
        web.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            allowFileAccess = false
            allowContentAccess = false
            userAgentString += " PinShift/1.5 (app.pinshift)"
        }
        web.webViewClient = object: WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                // External pages must stay outside the WebView that exposes the Phone bridge.
                if(request.url.host == "www.openstreetmap.org" ||
                    request.url.toString() == "https://github.com/AYUSHOPBOLTE001/Location_emu") runCatching { startActivity(Intent(Intent.ACTION_VIEW,request.url)) }
                return true
            }
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                val url = request.url
                if(url.host != "appassets.androidplatform.net") return null
                val path = url.path!!.drop(1)
                val mime = when(path) {
                    "index.html" -> "text/html"
                    "timers.js", "icons.js", "app.js", "package/dist/leaflet.js" -> "application/javascript"
                    "app.css", "package/dist/leaflet.css" -> "text/css"
                    else -> return WebResourceResponse("text/plain","UTF-8",null)
                }
                return WebResourceResponse(mime,"UTF-8",assets.open(path))
            }
            override fun onPageFinished(view: WebView,url: String) { ready=true }
        }
        web.addJavascriptInterface(Controls(),"Phone")
        web.loadUrl("https://appassets.androidplatform.net/index.html")
    }

    override fun onConfigurationChanged(config: android.content.res.Configuration) {
        super.onConfigurationChanged(config)
        if (ready) web.evaluateJavascript("applyTheme()",null)
    }
    inner class Controls {
        @JavascriptInterface fun version(): String =
            packageManager.getPackageInfo(packageName, 0).versionName.orEmpty()

        @JavascriptInterface fun systemDark(): Boolean =
            resources.configuration.uiMode and android.content.res.Configuration.UI_MODE_NIGHT_MASK ==
                android.content.res.Configuration.UI_MODE_NIGHT_YES
        @JavascriptInterface fun bars(light: Boolean) = runOnUiThread {
            val color = if(light) android.graphics.Color.WHITE else android.graphics.Color.rgb(21,31,48)
            (web.parent as? View)?.setBackgroundColor(color)
            web.setBackgroundColor(color)
            window.statusBarColor = color
            window.navigationBarColor = color
            if(Build.VERSION.SDK_INT >= 30) {
                val mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS or
                    WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
                window.insetsController?.setSystemBarsAppearance(if(light) mask else 0, mask)
            } else {
                window.decorView.systemUiVisibility = if(light)
                    View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR else 0
            }
        }
        @JavascriptInterface fun locate() = runOnUiThread { fix.request() }
        @JavascriptInterface fun settings() = runOnUiThread {
            runCatching { startActivity(Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS)) }
                .onFailure { startActivity(Intent(Settings.ACTION_SETTINGS)) }
        }
        @JavascriptInterface fun start(spec: String) {
            if(spec.length > 4000000) return
            runOnUiThread {
                if(Simulation.active != null) return@runOnUiThread
                val ops = getSystemService(AppOpsManager::class.java)
                if(ops.checkOpNoThrow("android:mock_location",applicationInfo.uid,packageName)!=AppOpsManager.MODE_ALLOWED) {
                    AlertDialog.Builder(this@Main).setTitle("Enable mock GPS")
                        .setMessage("Open Developer options → Select mock location app → PinShift. Turn on device Location, then return and tap Start.")
                        .setPositiveButton("Developer options") { _,_-> settings() }.setNegativeButton("Cancel",null).show()
                    return@runOnUiThread
                }
                fix.cancel()
                Simulation.error = ""
                runCatching {
                    filesDir.resolve("play.json").writeText(spec)

                    if(Build.VERSION.SDK_INT>=33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0)
                        requestPermissions(arrayOf("android.permission.POST_NOTIFICATIONS"),1)
                    else launchSimulation()
                }.onFailure { Simulation.error="Could not start simulation. Try again." }
            }
        }
        @JavascriptInterface fun editRoute() = runOnUiThread {
            Simulation.active?.let {
                it.editRoute()
                web.evaluateJavascript("editFromHere(${it.status()})", null)
            }
        }
        @JavascriptInterface fun finishEdit(spec: String) = runOnUiThread {
            val service = Simulation.active ?: return@runOnUiThread
            if (!service.editing) return@runOnUiThread
            runCatching {
                require(spec.length <= 4000000)
                service.finishEdit(spec.ifEmpty { null })
                web.evaluateJavascript("editFinished(${service.status()})",null)
            }.onFailure {
                web.evaluateJavascript("editFailed()",null)
            }
        }
        @JavascriptInterface fun skipWait() = runOnUiThread { Simulation.active?.skipWait() }
        @JavascriptInterface fun pulse() = runOnUiThread { web.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK) }
        @JavascriptInterface fun stop() = runOnUiThread { Simulation.active?.shutdown() }
        @JavascriptInterface fun pause() = runOnUiThread { Simulation.active?.let { it.paused = !it.paused } }
        @JavascriptInterface fun speed(value: Double) = runOnUiThread { Simulation.active?.speed=value.coerceIn(1.0,150.0) }
    }
    private fun launchSimulation() {
        runCatching { startForegroundService(Intent(this,Simulation::class.java)) }
            .onFailure { Simulation.error="Could not start simulation. Try again." }
    }
    override fun onRequestPermissionsResult(code: Int, permissions: Array<out String>, grants: IntArray) {
        super.onRequestPermissionsResult(code,permissions,grants)
        if(code == 1) launchSimulation()
        if(code == 2) fix.begin()
    }
    override fun onResume() { super.onResume(); main.post(poll) }
    override fun onPause() { main.removeCallbacks(poll); super.onPause() }
    override fun onStop() { fix.cancel(); super.onStop() }
    override fun onDestroy() { Simulation.active?.finishEdit(); web.destroy(); super.onDestroy() }
}
