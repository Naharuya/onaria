import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:onaria/app/asset_loader.dart';
import 'package:shared_preferences_platform_interface/in_memory_shared_preferences_async.dart';
import 'package:shared_preferences_platform_interface/shared_preferences_async_platform_interface.dart';

/// Exercise production content verification at the bundled review timestamp.
void testWidgetsWithBundledVerses(
  String description,
  WidgetTesterCallback callback,
) {
  final baseline = jsonDecode(
    File('assets/data/content_release_baseline.json').readAsStringSync(),
  ) as Map<String, dynamic>;
  final issued = DateTime.fromMillisecondsSinceEpoch(
    baseline['generatedAt'] as int,
  );
  testWidgets(description, (tester) async {
    final previous = SharedPreferencesAsyncPlatform.instance;
    SharedPreferencesAsyncPlatform.instance ??=
        InMemorySharedPreferencesAsync.empty();
    FlutterVerseAssetLoader.resetForTesting(
      clock: () => issued.add(const Duration(seconds: 1)),
    );
    try {
      await tester.runAsync(FlutterVerseAssetLoader.initializeLocal);
      await callback(tester);
    } finally {
      FlutterVerseAssetLoader.resetForTesting();
      SharedPreferencesAsyncPlatform.instance = previous;
    }
  });
}
