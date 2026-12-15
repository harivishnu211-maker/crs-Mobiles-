package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.credentials.CredentialManager
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.example.data.auth.attemptAutoSignIn
import com.example.data.auth.authStateFlow
import com.example.data.auth.onGoogleSignInClicked
import com.example.data.auth.signOutAdmin
import com.example.data.auth.verifyIsAuthorizedAdmin
import com.example.ui.AdminViewModel
import com.example.ui.ShopViewModel
import com.example.ui.admin.AdminAuthScreen
import com.example.ui.admin.AdminShell
import com.example.ui.shop.CartScreen
import com.example.ui.shop.ShopScreen
import com.example.ui.theme.CrsTheme
import com.google.firebase.Firebase
import com.google.firebase.auth.auth
import com.google.firebase.firestore.FirebaseFirestore

private object Routes {
    const val SHOP = "shop"
    const val CART = "cart"
    const val ADMIN = "admin"
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            CrsTheme {
                CrsMobilesApp()
            }
        }
    }
}

@Composable
fun CrsMobilesApp() {
    val context = LocalContext.current
    val navController = rememberNavController()
    val shopViewModel: ShopViewModel = viewModel(factory = ShopViewModel.factory(context))

    val products by shopViewModel.products.collectAsStateWithLifecycle()
    val shopConfig by shopViewModel.shopConfig.collectAsStateWithLifecycle()
    val cartItems by shopViewModel.cartItems.collectAsStateWithLifecycle()
    val isSubmittingService by shopViewModel.isSubmittingService.collectAsStateWithLifecycle()

    NavHost(
        navController = navController,
        startDestination = Routes.SHOP
    ) {
        composable(Routes.SHOP) {
            ShopScreen(
                products = products,
                cartItems = cartItems,
                shopConfig = shopConfig,
                isSubmittingService = isSubmittingService,
                onAddToCart = shopViewModel::addToCart,
                onUpdateCartQty = shopViewModel::updateCartQuantity,
                onSubmitServiceRequest = shopViewModel::submitServiceRequest,
                onOpenCart = { navController.navigate(Routes.CART) },
                onOpenAdmin = { navController.navigate(Routes.ADMIN) }
            )
        }

        composable(Routes.CART) {
            CartScreen(
                cartItems = cartItems,
                shopConfig = shopConfig,
                onUpdateQty = shopViewModel::updateCartQuantity,
                onClearCart = shopViewModel::clearCart,
                onBack = { navController.popBackStack() }
            )
        }

        composable(Routes.ADMIN) {
            AdminRouteHost(
                shopName = shopConfig.shopName,
                onBackToStore = { navController.popBackStack() }
            )
        }
    }
}

@Composable
private fun AdminRouteHost(
    shopName: String,
    onBackToStore: () -> Unit
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val credentialManager = remember(context) { CredentialManager.create(context) }
    val db = remember(context) {
        FirebaseFirestore.getInstance(context.applicationContext.getString(R.string.firestore_database_id))
    }

    val currentUser by remember { Firebase.auth.authStateFlow() }.collectAsStateWithLifecycle(
        initialValue = Firebase.auth.currentUser
    )

    var isCheckingAuth by remember { mutableStateOf(false) }
    var isSigningIn by remember { mutableStateOf(false) }
    var isAuthorizedAdmin by remember { mutableStateOf(false) }
    var unauthorizedEmail by remember { mutableStateOf<String?>(null) }
    var authError by remember { mutableStateOf<String?>(null) }
    var attemptedSilent by remember { mutableStateOf(false) }

    LaunchedEffect(currentUser?.uid) {
        val user = currentUser
        if (user == null) {
            isAuthorizedAdmin = false
            unauthorizedEmail = null
            if (!attemptedSilent) {
                attemptedSilent = true
                isCheckingAuth = true
                attemptAutoSignIn(
                    context = context,
                    credentialManager = credentialManager,
                    onAuthSuccess = { isCheckingAuth = false },
                    onUnauthenticated = { isCheckingAuth = false },
                    scope = scope
                )
            }
        } else {
            isCheckingAuth = true
            val ok = verifyIsAuthorizedAdmin(db, user)
            isAuthorizedAdmin = ok
            unauthorizedEmail = if (!ok) (user.email ?: "Current account") else null
            isCheckingAuth = false
        }
    }

    val activeUser = currentUser
    if (activeUser != null && isAuthorizedAdmin && !isCheckingAuth) {
        key(activeUser.uid) {
            val adminViewModel: AdminViewModel = viewModel(
                key = activeUser.uid,
                factory = AdminViewModel.factory(
                    context = context,
                    currentUserId = activeUser.uid,
                    currentUserEmail = activeUser.email.orEmpty()
                )
            )
            AdminShell(
                viewModel = adminViewModel,
                onViewStorefront = onBackToStore,
                onSignOut = {
                    isAuthorizedAdmin = false
                    signOutAdmin(credentialManager = credentialManager, scope = scope)
                }
            )
        }
    } else {
        AdminAuthScreen(
            shopName = shopName,
            isCheckingAuth = isCheckingAuth,
            isSigningIn = isSigningIn,
            unauthorizedEmail = unauthorizedEmail,
            authError = authError,
            onGoogleSignInClick = {
                authError = null
                isSigningIn = true
                onGoogleSignInClicked(
                    context = context,
                    credentialManager = credentialManager,
                    onAuthSuccess = { isSigningIn = false },
                    onAuthError = { err ->
                        isSigningIn = false
                        authError = err
                    },
                    scope = scope,
                    onAuthCancelled = { isSigningIn = false }
                )
            },
            onSignOut = {
                unauthorizedEmail = null
                authError = null
                signOutAdmin(credentialManager = credentialManager, scope = scope)
            },
            onBackToStore = onBackToStore
        )
    }
}
