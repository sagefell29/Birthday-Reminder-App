import { useEffect } from "react"

import { initializeDatabase } from "@/database/setup"
import { useNotificationTimer } from "@/hooks/useNotificationTimer"
import { useSettings } from "@/hooks/useSettings"

export function useAppInitializer() {

    useSettings()
    useNotificationTimer()

    useEffect(() => {

        async function initialize() {

            await initializeDatabase()

        }

        initialize()

    }, [])
}