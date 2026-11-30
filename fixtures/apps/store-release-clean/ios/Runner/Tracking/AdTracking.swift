import AdSupport
import AppTrackingTransparency

final class AdTracking {
    func configure() async {
        let status = await ATTrackingManager.requestTrackingAuthorization()
        guard status == .authorized else {
            AdsSDK.startNonPersonalized()
            return
        }
        let idfa = ASIdentifierManager.shared().advertisingIdentifier.uuidString
        AdsSDK.start(advertisingId: idfa)
    }
}
