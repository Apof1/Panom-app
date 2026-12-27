package expo.modules.kotlin.viewevent
// Olay gönderilmez; son gönderilen sınama için saklanır
fun interface ViewEventCallback<T> { operator fun invoke(arg: T) }
object Sent { @JvmField var last: Any? = null }
class ViewEventDelegate<T> { operator fun getValue(thisRef: Any?, property: kotlin.reflect.KProperty<*>): ViewEventCallback<T> = ViewEventCallback { Sent.last = it } }
@Suppress("FunctionName") fun <T> android.view.View.EventDispatcher(): ViewEventDelegate<T> = ViewEventDelegate()
