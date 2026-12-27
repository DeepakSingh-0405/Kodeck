import Strands from "@/components/Strands"
import React from "react"

function layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
          <div className="absolute inset-0">
            <Strands style={undefined} opacity={0.3} colors={["#FF4242", "#c40505", "#06B6D4", "#EAB308"]}/>
          </div>
    
          <div className="relative z-10">
            {children}
          </div>
        </div>
  )
}

export default layout
