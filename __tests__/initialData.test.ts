import {decode64,unlockSeed} from "../src/domain/setup/seed";
test("decodifica base64 e base64url",()=>{expect([...decode64("SGVsbG8=")]).toEqual([72,101,108,108,111]);expect([...decode64("-_8")]).toEqual([251,255]);});
test("rejeita chave de comprimento incorreto e chave errada",()=>{expect(()=>unlockSeed("abc")).toThrow();expect(()=>unlockSeed("AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")).toThrow();});
