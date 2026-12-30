"""Measure reference identity and duration for QEMU's playback-clock WAV."""
import math
def correlate(a,b):
    if len(a)!=len(b) or len(a)<2:return 0.0
    ma=sum(a)/len(a);mb=sum(b)/len(b)
    x=[v-ma for v in a];y=[v-mb for v in b]
    den=math.sqrt(sum(v*v for v in x)*sum(v*v for v in y))
    return sum(u*v for u,v in zip(x,y))/den if den else 0.0
def measure(captured,reference):
    peak=max(captured,default=0);threshold=max(20,peak*.02)
    active=[i for i,v in enumerate(captured) if v>threshold]
    # WAV is emitted only while the emulator's audio stream is active, not
    # continuously during the wall-clock observation. Match actual asset energy,
    # including the start and end, instead of treating its first seconds as noise.
    scores=[]
    for offset in range(-2,3):
        start=max(0,offset);rs=max(0,-offset)
        n=min(len(captured)-start,len(reference)-rs)
        if n>0:scores.append((correlate(captured[start:start+n],reference[rs:rs+n]),offset,n))
    score,offset,overlap=max(scores,default=(0,0,0))
    return {'audio_active_seconds':len(active),'peak_rms':peak,'reference_correlation':round(score,5),
      'reference_offset_seconds':offset,'reference_overlap_seconds':overlap,
      'captured_audio_seconds':len(captured),'first_active_sample_second':active[0] if active else None,
      'last_active_sample_second':active[-1] if active else None,
      'last_reference_audio_second':active[-1]-offset if active else None,
      'audio_proven':bool(len(reference)>=185 and abs(len(captured)-len(reference))<=4
        and overlap>=len(reference)-4 and score>=.93 and peak>=100
        and len(active)>=135 and active[0]-offset<=4 and active[-1]-offset>=170)}
