package expo.modules.kotlin.modules
// Expo'nun modül dilinin yalnızca kullandığımız parçaları: imzalar denetlenir, çalışmaz
class ModuleDefinitionBuilder {
  fun Name(name: String) {}
  fun OnCreate(body: () -> Unit) {}
  fun Function(name: String, body: () -> Any?) {}
  inline fun <reified R, reified A> Function(name: String, crossinline body: (A) -> R) {}
  inline fun <reified R, reified A, reified B> Function(name: String, crossinline body: (A, B) -> R) {}
  inline fun <reified R, reified A, reified B, reified C> Function(name: String, crossinline body: (A, B, C) -> R) {}
  fun AsyncFunction(name: String, body: () -> Any?) {}
  inline fun <reified R, reified A> AsyncFunction(name: String, crossinline body: (A) -> R) {}
  inline fun <reified R, reified A, reified B> AsyncFunction(name: String, crossinline body: (A, B) -> R) = expo.modules.kotlin.functions.AsyncFunctionComponent()
  inline fun <reified R, reified A, reified B> AsyncFunction(name: String, crossinline body: (A, B, expo.modules.kotlin.Promise) -> R) {}
  inline fun <reified R, reified A, reified B, reified C> AsyncFunction(name: String, crossinline body: (A, B, C, expo.modules.kotlin.Promise) -> R) {}
  inline fun <reified R, reified A, reified B, reified C, reified D> AsyncFunction(name: String, crossinline body: (A, B, C, D, expo.modules.kotlin.Promise) -> R) {}
  inline fun <reified R, reified A, reified B, reified C, reified D, reified E, reified F> AsyncFunction(name: String, crossinline body: (A, B, C, D, E, F) -> R) {}
  inline fun <reified T : android.view.View> View(type: kotlin.reflect.KClass<T>, body: ViewBuilder<T>.() -> Unit) { ViewBuilder<T>().body() }
}
class ViewBuilder<T : android.view.View> { fun Name(name: String) {}; fun Events(vararg names: String) {}; inline fun <reified V : android.view.View, reified P> Prop(name: String, noinline body: (V, P) -> Unit) {} }
class ModuleDefinitionData
abstract class Module { val appContext = expo.modules.kotlin.AppContext(); abstract fun definition(): ModuleDefinitionData }
fun Module.ModuleDefinition(body: ModuleDefinitionBuilder.() -> Unit): ModuleDefinitionData { ModuleDefinitionBuilder().body(); return ModuleDefinitionData() }
