-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod,SourceFile,LineNumberTable

# Keep Android component classes referenced by AndroidManifest.xml
-keep public class * extends android.app.Activity
-keep public class * extends android.app.Service
-keep public class * extends android.content.BroadcastReceiver
-keep public class * extends android.content.ContentProvider

# Keep all @JavascriptInterface methods and owning classes
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.agy.bridge.** { *; }
-keep class com.agy.phone.** { *; }
-keep class com.agy.ru.** { *; }
-keep class com.agy.ui.launcher.** { *; }
-keep class com.agy.update.UpdateApkProvider { *; }
-keep class com.agy.util.AppFileProvider { *; }
-keep class com.agy.shell.** { *; }
-keep class moe.shizuku.api.BinderContainer { *; }

# Keep R and BuildConfig
-keep class com.agy.R { *; }
-keep class com.agy.R$* { *; }
-keep class com.agy.BuildConfig { *; }

# Keep reflection targets (Shizuku / WebView / Theme)
-keepclassmembers class * {
    public static void main(java.lang.String[]);
}
-dontwarn android.os.**
-dontwarn java.lang.**
-dontwarn rikka.**
