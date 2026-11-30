import AdSupport
import AppTrackingTransparency

final class AdTracking {
    func configure() {
        let idfa = ASIdentifierManager.shared().advertisingIdentifier.uuidString
        AdsSDK.start(advertisingId: idfa)
    }

    func requestPermission() {
        ATTrackingManager.requestTrackingAuthorization { _ in }
    }
}
