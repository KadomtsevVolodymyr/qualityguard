import CoreLocation

final class NearbyMap: NSObject {
    private let manager = CLLocationManager()

    func start() {
        manager.requestWhenInUseAuthorization()
    }
}
