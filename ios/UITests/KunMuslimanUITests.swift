import XCTest
final class KunMuslimanUITests: XCTestCase {
    override func setUpWithError() throws { continueAfterFailure = false }
    func testNativeOfflineQuranAndNavigation() throws {
        let app=XCUIApplication();app.launchArguments=["-kun-offline-test"];app.launchEnvironment["KUN_RESET_OFFLINE_PAGE"]="1";app.launch()
        let open=app.buttons["Открыть Коран офлайн"]
        XCTAssertTrue(open.waitForExistence(timeout:15));open.tap()
        XCTAssertTrue(app.navigationBars["Коран офлайн"].waitForExistence(timeout:15))
        XCTAssertTrue(app.staticTexts["1 / 604"].waitForExistence(timeout:15))
        let next=app.buttons.matching(NSPredicate(format:"label CONTAINS %@","Следующая")).firstMatch
        XCTAssertTrue(next.exists);next.tap();XCTAssertTrue(app.staticTexts["2 / 604"].waitForExistence(timeout:15), app.debugDescription)
        let prev=app.buttons.matching(NSPredicate(format:"label CONTAINS %@","Назад")).firstMatch
        XCTAssertTrue(prev.exists);prev.tap();XCTAssertTrue(app.staticTexts["1 / 604"].waitForExistence(timeout:15), app.debugDescription)
        app.buttons["Закрыть"].tap();XCTAssertTrue(open.waitForExistence(timeout:8))
    }
    func testBundledV131EntryWithoutRealAccount() throws {
        let app=XCUIApplication();app.launch();let entry=app.buttons.matching(NSPredicate(format:"label CONTAINS %@","Продолжить как гость")).firstMatch
        XCTAssertTrue(entry.waitForExistence(timeout:35),app.debugDescription)
        // Do not tap guest: the production Firebase backend must not be used by CI.
    }
    func testNativeToolsScreen() throws {
        let app=XCUIApplication();app.launchArguments=["-kun-offline-test"];app.launch()
        let tools=app.buttons["Функции iPhone"];XCTAssertTrue(tools.waitForExistence(timeout:15));tools.tap()
        XCTAssertTrue(app.navigationBars["Функции iPhone"].waitForExistence(timeout:10));XCTAssertTrue(app.switches["Напоминания iPhone"].exists)
        app.buttons["Готово"].tap();XCTAssertTrue(tools.waitForExistence(timeout:5))
    }
}
