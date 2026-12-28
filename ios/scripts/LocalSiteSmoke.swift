import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif

@main struct LocalSiteSmoke {
    static func main() async throws {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try FileManager.default.createDirectory(at:root,withIntermediateDirectories:true)
        defer { try? FileManager.default.removeItem(at: root) }
        try Data("v131".utf8).write(to:root.appendingPathComponent("index.html"))
        try Data([0,1,2,3,4]).write(to:root.appendingPathComponent("sample.m4a"))
        try Data("{}".utf8).write(to:root.appendingPathComponent("sample.json"))
        try Data([31,139,8]).write(to:root.appendingPathComponent("sample.gz"))
        let router = LocalSiteRouter(root:root)
        var count=0
        func request(_ target:String,method:String="GET",host:String="127.0.0.1:38143",extra:String="") -> LocalHTTPResponse {
            router.response(Data("\(method) \(target) HTTP/1.1\r\nHost: \(host)\r\n\(extra)\r\n".utf8))
        }
        func expect(_ condition:Bool,_ message:String) {
            guard condition else { fatalError(message) };count += 1
        }
        let home=request("/Kunmusliman/");expect(home.status==200,"home");expect(String(data:home.body,encoding:.utf8)=="v131","body")
        expect(request("/Kunmusliman/index.html?q=test").status==200,"query")
        let head=request("/Kunmusliman/sample.m4a",method:"HEAD");expect(head.status==200 && head.body.isEmpty && head.headers["Content-Length"]=="5","head")
        let range=request("/Kunmusliman/sample.m4a",extra:"Range: bytes=1-3\r\n");expect(range.status==206 && range.body==Data([1,2,3])&&range.headers["Content-Range"]=="bytes 1-3/5","range")
        expect(request("/Kunmusliman/sample.m4a",extra:"Range: bytes=-2\r\n").body==Data([3,4]),"suffix")
        expect(request("/Kunmusliman/sample.m4a",extra:"Range: bytes=5-\r\n").status==416,"out of range")
        expect(request("/Kunmusliman/sample.json").headers["Content-Type"]=="application/json","json mime")
        expect(request("/Kunmusliman/sample.gz").headers["Content-Type"]=="application/gzip","raw gzip")
        expect(request("/Kunmusliman/../index.html").status==403,"traversal")
        expect(request("/Kunmusliman/%2e%2e/index.html").status==403,"encoded traversal")
        expect(request("/Kunmusliman/%5cindex.html").status==403,"backslash")
        expect(request("/Kunmusliman/_secret").status==403,"private path")
        expect(request("/other/index.html").status==404,"prefix")
        expect(request("/Kunmusliman/missing").status==404,"missing")
        expect(request("/Kunmusliman/",method:"POST").status==405,"read only")
        expect(request("/Kunmusliman/",host:"evil.example").status==403,"host")
        let server=LocalSiteServer(root:root)
        let ready=await withCheckedContinuation { (c:CheckedContinuation<Bool,Never>) in server.start { c.resume(returning:$0) } }
        expect(ready,"loopback listen")
        let configuration=URLSessionConfiguration.ephemeral;configuration.timeoutIntervalForRequest=5
        let session=URLSession(configuration:configuration)
        let (body,response)=try await session.data(from:URL(string:"http://127.0.0.1:38143/Kunmusliman/")!)
        expect((response as? HTTPURLResponse)?.statusCode==200 && String(data:body,encoding:.utf8)=="v131","real HTTP roundtrip")
        server.stop()
        print("LocalSiteSmoke: \(count)/\(count) passed")
    }
}
