# Records the mic two ways at once, lossless, bypassing OBS, so OBS's own
# recording of the same take can be compared against them.
#   mic-direct_MicIn.wav       the "Mic In (Wave:XLR)" device OBS listens to
#   mic-direct_StreamMix.wav   Wave Link's Stream Mix (the mic after Wave Link)
# Works from any folder.
$ErrorActionPreference = "Stop"
$ff = Join-Path $PSScriptRoot "node_modules\ffmpeg-static\ffmpeg.exe"
if (-not (Test-Path $ff)) { throw "ffmpeg not found at $ff. Run 'npm install' in the capture folder." }
$out = Join-Path $PSScriptRoot "..\footage\stage-1"
New-Item -ItemType Directory -Force $out | Out-Null

Write-Host ""
Write-Host "Pause any music. Then press Ctrl+Shift+F9 to start OBS recording." -ForegroundColor Yellow
for ($i = 8; $i -ge 1; $i--) { Write-Host "  starting in $i"; Start-Sleep 1 }
Write-Host ""
Write-Host "RECORDING for 15 seconds: 3 seconds silent, then talk normally." -ForegroundColor Green
# The Wave:XLR is named by its device ID: the ":" in its name breaks ffmpeg's parser.
$mic = 'audio=@device_cm_{33D9A762-90C8-11D0-BD43-00A0C911CE86}\wave_{C7799D99-B029-42EB-A2A8-9C9B4ACACD32}'
& $ff -hide_banner -loglevel error -y `
  -f dshow -sample_rate 48000 -audio_buffer_size 50 -i $mic `
  -f dshow -sample_rate 48000 -audio_buffer_size 50 -i "audio=Stream Mix (Elgato Virtual Audio)" `
  -map 0:a -t 15 -c:a pcm_s24le (Join-Path $out "mic-direct_MicIn.wav") `
  -map 1:a -t 15 -c:a pcm_s24le (Join-Path $out "mic-direct_StreamMix.wav")
Write-Host ""
Write-Host "Done. Press Ctrl+Shift+F10 to stop OBS." -ForegroundColor Yellow
