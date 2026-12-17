import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_core/firebase_core.dart';
import 'app.dart';
import 'data/services/firebase_service.dart';

/// EthioLingo Mobile Application Entry Point
/// 
/// This app follows Clean Architecture principles with:
/// - Domain Layer: Business logic and entities
/// - Data Layer: Repositories and data sources
/// - Presentation Layer: UI and state management
void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  // Initialize Firebase
  await Firebase.initializeApp();
  
  // Initialize Firebase Service (Singleton)
  await FirebaseService().initialize();
  
  runApp(
    const ProviderScope(
      child: EthioLingoApp(),
    ),
  );
}
