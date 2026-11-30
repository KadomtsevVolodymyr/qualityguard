import Foundation

enum Diagnostics {
    static func sessionSnapshot() -> [String: Any] {
        let uptime = ProcessInfo.processInfo.systemUptime
        return ["uptime": uptime, "platform": "ios"]
    }
}
