ALTER TABLE `apiConfigs` ADD `xuntouKey` varchar(255);--> statement-breakpoint
ALTER TABLE `apiConfigs` ADD `xuntouEnabled` int DEFAULT 0;--> statement-breakpoint
ALTER TABLE `apiConfigs` ADD `xuntouPriority` int DEFAULT 1;