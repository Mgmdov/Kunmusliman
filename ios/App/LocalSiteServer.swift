import Foundation
import Network

// A read-only local HTTP origin for the exact bundled public site.
// No database, credentials, uploads or remote routing are served here.
struct LocalHTTPResponse {
    let status: Int
    var headers: [String:String]
    let body: Data
    func packet() -> Data {
        let phrases = [200:"OK",206:"Partial Content",400:"Bad Request",403:"Forbidden",404:"Not Found",405:"Method Not Allowed",416:"Range Not Satisfiable"]
        var h = "HTTP/1.1 \(status) \(phrases[status] ?? "Error")\r\n"
        for (key,value) in headers.sorted(by:{$0.key<$1.key}) { h += "\(key): \(value)\r\n" }
        h += "\r\n"
        var p=Data(h.utf8);p.append(body);return p
    }
}
struct LocalSiteRouter {
    static let host="127.0.0.1:38143"
    static let prefix="/Kunmusliman/"
    let root:URL
    private func make(_ status:Int,_ data:Data=Data(),type:String="text/plain; charset=utf-8",head:Bool=false,extra:[String:String]=[:]) -> LocalHTTPResponse {
        var headers = ["Content-Type":type,"Content-Length":String(data.count),"Cache-Control":"no-store","Connection":"close","X-Content-Type-Options":"nosniff"]
        for (k,v) in extra { headers[k]=v }
        return LocalHTTPResponse(status:status,headers:headers,body:head ? Data():data)
    }
    func response(_ bytes:Data) -> LocalHTTPResponse {
        guard bytes.count <= 16_384,let lines=String(data:bytes,encoding:.utf8)?.components(separatedBy:"\r\n"), let initial=lines.first else{return make(400)}
        let parts=initial.split(separator:" ",omittingEmptySubsequences:true)
        guard parts.count==3,parts[2]=="HTTP/1.1"||parts[2]=="HTTP/1.0" else{return make(400)}
        let method=String(parts[0]),head=method=="HEAD"
        guard method=="GET"||head else{return make(405,extra:["Allow":"GET, HEAD"])}
        var fields:[String:String]=[:]
        for field in lines.dropFirst(){if field.isEmpty{break};let x=field.split(separator:":",maxSplits:1,omittingEmptySubsequences:false);guard x.count==2 else{return make(400)};let k=x[0].lowercased();guard fields[k]==nil else{return make(400)};fields[k]=x[1].trimmingCharacters(in:.whitespaces)}
        guard fields["host"]?.lowercased()==Self.host else{return make(403)}
        let raw=String(parts[1]).split(separator:"?",maxSplits:1,omittingEmptySubsequences:false).first.map(String.init) ?? ""
        guard let path=raw.removingPercentEncoding,path.hasPrefix(Self.prefix) else{return make(404)}
        let relative=String(path.dropFirst(Self.prefix.count))
        guard !relative.contains("\\"),!relative.contains("\0"),!relative.contains(":") else{return make(403)}
        let name=relative.isEmpty ? "index.html":relative
        let segments=name.split(separator:"/",omittingEmptySubsequences:false)
        guard segments.allSatisfy({ !$0.isEmpty && !$0.hasPrefix(".") && !$0.hasPrefix("_") && !["private","secrets","credentials"].contains($0.lowercased())}) else{return make(403)}
        let canonicalRoot=root.standardizedFileURL.resolvingSymlinksInPath()
        let file=canonicalRoot.appendingPathComponent(name).standardizedFileURL.resolvingSymlinksInPath()
        guard file.path.hasPrefix(canonicalRoot.path+"/") else{return make(403)}
        guard let data=try? Data(contentsOf:file,options:.mappedIfSafe),data.count <= 32*1024*1024 else{return make(404)}
        let mime=Self.mime(file.pathExtension.lowercased())
        if let requested=fields["range"] {
            guard requested.hasPrefix("bytes="), !requested.contains(",") else{return make(416,extra:["Content-Range":"bytes */\(data.count)"])}
            let r=requested.dropFirst(6).split(separator:"-",maxSplits:1,omittingEmptySubsequences:false)
            var lo:Int?,hi:Int?
            if r.count==2,data.count>0 {
                if r[0].isEmpty,let n=Int(r[1]),n>0 {lo=max(0,data.count-n);hi=data.count-1}
                else if let start=Int(r[0]),start>=0,start<data.count {
                    lo=start
                    if r[1].isEmpty{hi=data.count-1}else if let e=Int(r[1]),e>=start{hi=min(e,data.count-1)}
                }
            }
            guard let l=lo,let h=hi,l<=h else{return make(416,extra:["Content-Range":"bytes */\(data.count)"])}
            return make(206,data.subdata(in:l..<h+1),type:mime,head:head,extra:["Content-Range":"bytes \(l)-\(h)/\(data.count)","Accept-Ranges":"bytes"])
        }
        return make(200,data,type:mime,head:head,extra:["Accept-Ranges":"bytes"])
    }
    private static func mime(_ ext:String)->String {
        switch ext {
        case "html":"text/html; charset=utf-8"
        case "css":"text/css; charset=utf-8"
        case "js","mjs":"text/javascript; charset=utf-8"
        case "json","geojson":"application/json"
        case "svg":"image/svg+xml"
        case "png":"image/png"
        case "jpg","jpeg":"image/jpeg"
        case "webp":"image/webp"
        case "ico":"image/x-icon"
        case "mp3":"audio/mpeg"
        case "m4a":"audio/mp4"
        case "mp4":"video/mp4"
        case "wav":"audio/wav"
        case "ogg":"audio/ogg"
        case "wasm":"application/wasm"
        case "woff":"font/woff"
        case "woff2":"font/woff2"
        case "ttf":"font/ttf"
        case "otf":"font/otf"
        case "gz":"application/gzip"
        case "glb":"model/gltf-binary"
        case "gltf":"model/gltf+json"
        case "txt","md":"text/plain; charset=utf-8"
        default:"application/octet-stream"
        }
    }
}

final class LocalSiteServer {
    static let shared=LocalSiteServer(root: Bundle.main.resourceURL!.appendingPathComponent("BundledSite"))
    private let router:LocalSiteRouter
    private let queue=DispatchQueue(label:"KunMusliman.local-site")
    private var listener:NWListener?
    private var ready=false
    private var pending:[(Bool)->Void]=[]
    init(root:URL){router=LocalSiteRouter(root:root)}
    func start(completion:@escaping(Bool)->Void) {
        queue.async {
            if self.ready { completion(true);return }
            self.pending.append(completion)
            guard self.listener==nil else{return}
            do {
                let params=NWParameters.tcp
                params.requiredLocalEndpoint = .hostPort(host:"127.0.0.1",port:NWEndpoint.Port(rawValue:38143)!)
                let l=try NWListener(using:params);self.listener=l
                l.newConnectionHandler={ [weak self] connection in self?.accept(connection) }
                l.stateUpdateHandler={ [weak self] state in
                    guard let self else{return}
                    switch state {
                    case .ready: self.ready=true;self.complete(true)
                    case .failed, .cancelled: self.ready=false;self.listener=nil;self.complete(false)
                    default:break
                    }
                }
                l.start(queue:self.queue)
            } catch { self.listener=nil;self.complete(false) }
        }
    }
    private func complete(_ ok:Bool){let callbacks=pending;pending.removeAll();callbacks.forEach{$0(ok)}}
    func stop(){queue.async{self.listener?.cancel();self.listener=nil;self.ready=false;self.complete(false)}}
    private func accept(_ connection:NWConnection) {
        connection.start(queue:queue)
        queue.asyncAfter(deadline:.now()+10){connection.cancel()}
        read(connection,Data())
    }
    private func read(_ connection:NWConnection,_ previous:Data) {
        connection.receive(minimumIncompleteLength:1,maximumLength:16_384){ [weak self] data,_,finished,error in
            guard let self else{connection.cancel();return}
            var message=previous;if let data{message.append(data)}
            guard error==nil,message.count<=16_384 else{connection.cancel();return}
            if message.range(of:Data("\r\n\r\n".utf8)) != nil {
                let response=self.router.response(message).packet()
                connection.send(content:response,completion:.contentProcessed{_ in connection.cancel()})
            } else if finished {connection.cancel()}
            else{self.read(connection,message)}
        }
    }
}
